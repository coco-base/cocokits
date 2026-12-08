import { formatNumber } from '@cocokits/cdk/i18n';
import { dataAttr } from '@cocokits/utils';
import { progressAnatomy } from './progress.anatomy';
import type {
  ProgressNumberInput,
  ProgressParts,
  ProgressProps,
  ProgressRangeInput,
  ProgressStatus,
  ProgressValueTextInput,
} from './progress.types';

/** The development warning for a value that is not a number. */
export const PROGRESS_VALUE_WARNING =
  'CocoKits: the value of a progress is not a finite number, so it is shown as indeterminate. Give a number or leave the value out.';

/** The development warning for a range that is not usable. */
export const PROGRESS_RANGE_WARNING =
  'CocoKits: the min and max of a progress must be finite numbers with min below max. The range is min to min + 100.';

/**
 * The development warning for a progress that nothing names. The adapter logs it once, one frame after mount, for a
 * root that has no accessible name and is not `aria-hidden="true"`.
 */
export const PROGRESS_NAME_WARNING =
  'CocoKits: a progress has no accessible name. Put a Label part in it, or give it aria-label or aria-labelledby.';

const DEFAULT_MIN = 0;
const DEFAULT_MAX = 100;
const FALLBACK_SPAN = 100;
const PERCENT_DEFAULT: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 0 };

interface Resolved {
  readonly status: ProgressStatus;
  /** The value inside the range; `undefined` when indeterminate. */
  readonly value: number | undefined;
  readonly min: number;
  readonly max: number;
  /** 0 to 100, not rounded; `undefined` when indeterminate. */
  readonly percent: number | undefined;
  readonly warnings: readonly string[];
}

/** A finite number, or `undefined`. A text counts when `Number` reads it and it is not empty. */
function toNumber(input: ProgressNumberInput): number | undefined {
  const number = typeof input === 'string' ? (input.trim() === '' ? Number.NaN : Number(input)) : input;
  return typeof number === 'number' && Number.isFinite(number) ? number : undefined;
}

function resolve({ value, min, max }: ProgressRangeInput): Resolved {
  const warnings: string[] = [];
  const bad = (input: ProgressNumberInput, number: number | undefined): boolean =>
    input !== undefined && input !== null && number === undefined;

  const minNumber = toNumber(min);
  const maxNumber = toNumber(max);
  const low = minNumber ?? DEFAULT_MIN;
  const high = maxNumber ?? DEFAULT_MAX;
  const validRange = !bad(min, minNumber) && !bad(max, maxNumber) && high > low;
  if (!validRange) warnings.push(PROGRESS_RANGE_WARNING);
  const lower = validRange ? low : (minNumber ?? DEFAULT_MIN);
  const upper = validRange ? high : lower + FALLBACK_SPAN;

  const valueNumber = toNumber(value);
  if (bad(value, valueNumber)) warnings.push(PROGRESS_VALUE_WARNING);
  if (valueNumber === undefined) {
    return { status: 'indeterminate', value: undefined, min: lower, max: upper, percent: undefined, warnings };
  }
  const clamped = Math.min(Math.max(valueNumber, lower), upper);
  return {
    status: clamped === upper ? 'complete' : 'progressing',
    value: clamped,
    min: lower,
    max: upper,
    percent: ((clamped - lower) / (upper - lower)) * 100,
    warnings,
  };
}

/**
 * Writes the value text, the one text of the Value part and `aria-valuetext`. Pure.
 *
 * @param input - The value, the range, the locale and the options of the text.
 * @returns `getValueLabel(value, max)` when it is given; else the number formatted by `format` (the fraction for
 * `style: 'percent'`, the value for any other style); else the whole percent, such as `42%`. `undefined` when
 * there is no value.
 * @example
 * getProgressValueText({ value: 42, locale: 'en-US' }); // '42%'
 */
export function getProgressValueText(input: ProgressValueTextInput): string | undefined {
  const { value, max, percent } = resolve(input);
  if (value === undefined || percent === undefined) return undefined;
  if (input.getValueLabel) return input.getValueLabel(value, max);
  const format = input.format;
  if (format === undefined) return formatNumber(percent / 100, input.locale, PERCENT_DEFAULT);
  return formatNumber(format.style === 'percent' ? percent / 100 : value, input.locale, format);
}

/** The number as CSS text: at most three decimals, then `%`. */
function percentText(percent: number): string {
  return `${String(Math.round(percent * 1000) / 1000)}%`;
}

/**
 * Computes the props of every Progress part. Pure: no DOM, same result on the server and the client.
 *
 * @param props - The id, the value and range, the value text and the author's name attributes.
 * @returns The part props, the status and the development warnings.
 */
export function getProgressProps(props: ProgressProps): ProgressParts {
  const { status, value, min, max, percent, warnings } = resolve(props);
  const classes = progressAnatomy.classes;
  const state = {
    'data-indeterminate': dataAttr(status === 'indeterminate'),
    'data-complete': dataAttr(status === 'complete'),
  } as const;
  const text = value === undefined || props.valueText === undefined ? '' : props.valueText;
  const labelId = `${props.id}-label`;
  const ariaLabel = props.ariaLabel === '' ? undefined : props.ariaLabel;
  const own = props.ariaLabelledby === '' ? undefined : props.ariaLabelledby;
  return {
    root: {
      class: classes.root,
      id: props.id,
      role: 'progressbar',
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-valuenow': value,
      'aria-valuetext': text === '' ? undefined : text,
      'aria-label': ariaLabel,
      'aria-labelledby': own ?? (ariaLabel === undefined ? labelId : undefined),
      style: percent === undefined ? undefined : { '--progress-percent': percentText(percent) },
      ...state,
    },
    track: { class: classes.track, ...state },
    indicator: { class: classes.indicator, ...state },
    label: { class: classes.label, id: labelId, ...state },
    value: { class: classes.value, 'aria-hidden': 'true', text, ...state },
    status,
    warnings,
  };
}
