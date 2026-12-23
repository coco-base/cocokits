import { formatNumber, isPartialNumber, parseNumber } from '@cocokits/cdk/i18n';
import type {
  NumberFieldCommit,
  NumberFieldDirection,
  NumberFieldEdit,
  NumberFieldInputMode,
  NumberFieldKeyAction,
  NumberFieldKeyEvent,
  NumberFieldKeyRow,
  NumberFieldRules,
  NumberFieldSteps,
} from './number-field.types';

/** The most digits `Number.prototype.toFixed` takes. */
const MAX_FRACTION_DIGITS = 100;

/**
 * The text of a value in the locale's format.
 *
 * @param value - The value; `null` is empty.
 * @param rules - The locale and format options.
 * @returns The formatted text, or `''` for `null`.
 */
export function formatNumberFieldValue(
  value: number | null,
  rules: Pick<NumberFieldRules, 'locale' | 'formatOptions'>,
): string {
  return value === null ? '' : formatNumber(value, rules.locale, rules.formatOptions);
}

/**
 * Keeps a number inside `[min, max]`. The limits are used as given.
 *
 * @param value - The number.
 * @param rules - The limits; a limit that is not set does not apply.
 * @returns The number, or the limit it went past.
 */
export function clampNumberFieldValue(value: number, rules: Pick<NumberFieldRules, 'min' | 'max'>): number {
  const { min, max } = rules;
  if (max !== undefined && value > max) return max;
  if (min !== undefined && value < min) return min;
  return value;
}

/** The number the formatted text of a number stands for (`1.23456` shows `1.235`, so it is `1.235`). */
function shownNumber(value: number, rules: Pick<NumberFieldRules, 'locale' | 'formatOptions'>): number {
  return parseNumber(formatNumberFieldValue(value, rules), rules.locale, rules.formatOptions) ?? value;
}

/** The number of digits after the decimal point of a number, also for exponent notation. */
function fractionDigits(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const [mantissa = '', exponent = '0'] = value.toExponential().split('e');
  const digits = (mantissa.split('.')[1] ?? '').length;
  return Math.min(MAX_FRACTION_DIGITS, Math.max(0, digits - Number(exponent)));
}

/**
 * Whether the value lies outside `[min, max]`.
 *
 * @param value - The value; `null` is never out of range.
 * @param rules - The limits.
 * @returns `true` when a limit is set and the value is past it.
 */
export function isNumberFieldOutOfRange(value: number | null, rules: Pick<NumberFieldRules, 'min' | 'max'>): boolean {
  return value !== null && clampNumberFieldValue(value, rules) !== value;
}

/**
 * Whether a stepper can step: the value is not at or past its limit. With no value both can step. The field
 * being disabled or read-only is the caller's rule, not this one's.
 *
 * @param value - The value.
 * @param direction - The stepper.
 * @param rules - The limits.
 * @returns `true` when a step in the direction would move the value.
 */
export function canStepNumberField(
  value: number | null,
  direction: NumberFieldDirection,
  rules: Pick<NumberFieldRules, 'min' | 'max'>,
): boolean {
  if (value === null) return true;
  if (direction === 'increment') return rules.max === undefined || value < rules.max;
  return rules.min === undefined || value > rules.min;
}

/**
 * Commits the text the user typed. Pure. In order: unchanged text changes nothing; empty text gives `null`;
 * text with no number keeps the value and shows its text again; a number is set to the number its formatted text
 * stands for, then clamped to `[min, max]`.
 *
 * @param text - The text in the input.
 * @param value - The value before the commit.
 * @param rules - The locale, format options and limits.
 * @returns The new value, the text to show and whether the value changed.
 */
export function commitNumberFieldText(text: string, value: number | null, rules: NumberFieldRules): NumberFieldCommit {
  const current = formatNumberFieldValue(value, rules);
  if (text === current) return { value, text: current, changed: false };
  if (text.trim() === '') return { value: null, text: '', changed: value !== null };
  const parsed = parseNumber(text, rules.locale, rules.formatOptions);
  if (parsed === null) return { value, text: current, changed: false };
  const next = clampNumberFieldValue(shownNumber(parsed, rules), rules);
  return { value: next, text: formatNumberFieldValue(next, rules), changed: next !== value };
}

/**
 * The value after one step. From `null` the result is `min` when set, else `0`, clamped, in both directions. From
 * a number: add or subtract, round to the larger fraction-digit count of the value and the step (`0.1 + 0.2` is
 * `0.3`), set to the number the format shows, clamp last. There is no snapping to multiples of the step.
 *
 * @param value - The committed value.
 * @param direction - The direction.
 * @param size - `step` or `largeStep`.
 * @param rules - The locale, format options, limits and step sizes.
 * @returns The new value.
 */
export function stepNumberFieldValue(
  value: number | null,
  direction: NumberFieldDirection,
  size: 'step' | 'largeStep',
  rules: NumberFieldRules & NumberFieldSteps,
): number {
  if (value === null) return clampNumberFieldValue(rules.min ?? 0, rules);
  const step = rules.step ?? 1;
  const amount = size === 'step' ? step : (rules.largeStep ?? step * 10);
  const signed = direction === 'increment' ? amount : -amount;
  const digits = Math.max(fractionDigits(value), fractionDigits(amount));
  const sum = Number((value + signed).toFixed(digits));
  return clampNumberFieldValue(shownNumber(sum, rules), rules);
}

/**
 * The value a key action leads to: a step, or the limit as given; the value unchanged when that limit is not set.
 *
 * @param action - A `step` or `limit` action of {@link getNumberFieldKeyAction}.
 * @param value - The committed value.
 * @param rules - The locale, format options, limits and step sizes.
 * @returns The new value.
 */
export function applyNumberFieldKeyAction(
  action: Exclude<NumberFieldKeyAction, { readonly type: 'commit' }>,
  value: number | null,
  rules: NumberFieldRules & NumberFieldSteps,
): number | null {
  if (action.type === 'step') return stepNumberFieldValue(value, action.direction, action.size, rules);
  return (action.limit === 'min' ? rules.min : rules.max) ?? value;
}

const arrowRow = (metaKey: string, shift: boolean, size: 'step' | 'largeStep'): NumberFieldKeyRow => ({
  metaKey,
  keys: ['ArrowUp', 'ArrowDown'],
  shift,
  action: (key) => ({ type: 'step', direction: key === 'ArrowUp' ? 'increment' : 'decrement', size }),
});

/**
 * The keys the input handles, as data. Each row names the row of the meta keyboard table it implements. Home and
 * End apply only while that limit is set; Enter commits and the adapter does not prevent its default.
 */
export const numberFieldKeymap: readonly NumberFieldKeyRow[] = [
  arrowRow('Up Arrow / Down Arrow', false, 'step'),
  arrowRow('Shift + Up / Down Arrow, Page Up / Page Down', true, 'largeStep'),
  {
    metaKey: 'Shift + Up / Down Arrow, Page Up / Page Down',
    keys: ['PageUp', 'PageDown'],
    action: (key) => ({ type: 'step', direction: key === 'PageUp' ? 'increment' : 'decrement', size: 'largeStep' }),
  },
  {
    metaKey: 'Home / End',
    keys: ['Home', 'End'],
    shift: false,
    action: (key) => ({ type: 'limit', limit: key === 'Home' ? 'min' : 'max' }),
  },
  { metaKey: 'Enter', keys: ['Enter'], action: () => ({ type: 'commit' }) },
];

/**
 * What a keydown in the input does. Keys are semantic: arrows are not mapped through the text direction.
 *
 * @param event - The keydown.
 * @param rules - The limits: Home and End act only while their limit is set.
 * @returns The action, or `null` when the key is native (an IME composition, Ctrl, Alt or Meta held, a key that
 * is not in the map, Home or End with no limit).
 */
export function getNumberFieldKeyAction(
  event: NumberFieldKeyEvent,
  rules: Pick<NumberFieldRules, 'min' | 'max'>,
): NumberFieldKeyAction | null {
  if (event.isComposing === true || event.keyCode === 229) return null;
  if (event.ctrlKey || event.altKey || event.metaKey) return null;
  const row = numberFieldKeymap.find(
    (candidate) =>
      candidate.keys.includes(event.key) && (candidate.shift === undefined || candidate.shift === event.shiftKey),
  );
  if (!row) return null;
  const action = row.action(event.key);
  if (action.type === 'limit' && rules[action.limit] === undefined) return null;
  return action;
}

/**
 * The text an edit leaves in an input: the inserted text replaces the selection.
 *
 * @param text - The text before.
 * @param selectionStart - The start of the selection.
 * @param selectionEnd - The end of the selection.
 * @param inserted - The text typed, pasted or dropped; `''` deletes the selection.
 * @returns The text after the edit.
 */
export function applyNumberFieldEdit(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  inserted: string,
): string {
  return text.slice(0, selectionStart) + inserted + text.slice(selectionEnd);
}

/**
 * The typing filter: whether an edit may enter the input. An edit whose resulting text cannot become a number
 * (a letter, a second decimal separator, a minus when `min` is not below 0) is refused. A deletion and an IME
 * composition are never refused; the commit checks what is left.
 *
 * @param edit - The `inputType`, the composition flag and the resulting text.
 * @param rules - The locale, format options and limits.
 * @returns `true` when the edit may go on.
 */
export function isNumberFieldEditAllowed(edit: NumberFieldEdit, rules: NumberFieldRules): boolean {
  if (edit.isComposing === true || edit.inputType === 'insertCompositionText') return true;
  if (edit.inputType.startsWith('delete') || edit.nextText === '') return true;
  return isPartialNumber(edit.nextText, rules.locale, {
    ...rules.formatOptions,
    ...(rules.min === undefined ? {} : { minValue: rules.min }),
    ...(rules.max === undefined ? {} : { maxValue: rules.max }),
  });
}

/**
 * The `inputmode` of the input by the rule: `min` of 0 or more gives `numeric` when the format shows no fraction
 * digit, else `decimal`; any other case gives `text`, because a phone keypad may lack a minus key. It reads props
 * only, never the user agent, so the server and the client agree.
 *
 * @param rules - The locale, format options and `min`.
 * @returns The value for `inputmode`.
 */
export function getNumberFieldInputMode(
  rules: Pick<NumberFieldRules, 'min' | 'locale' | 'formatOptions'>,
): NumberFieldInputMode {
  if (rules.min === undefined || rules.min < 0) return 'text';
  const { maximumFractionDigits } = new Intl.NumberFormat(rules.locale, rules.formatOptions).resolvedOptions();
  return maximumFractionDigits === 0 ? 'numeric' : 'decimal';
}

/**
 * What a form submits for the value: its number as text, or `''` for `null`.
 *
 * @param value - The value.
 * @returns The text of the hidden input.
 */
export const toNumberFieldFormValue = (value: number | null): string => (value === null ? '' : String(value));
