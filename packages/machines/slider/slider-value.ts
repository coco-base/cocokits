import type {
  SliderIssue,
  SliderLimits,
  SliderProps,
  SliderScale,
  SliderThumbIndex,
  SliderValue,
} from './slider.types';

/** The props that make the scale. */
export type SliderScaleInput = Pick<SliderProps, 'min' | 'max' | 'step' | 'largeStep' | 'minStepsBetweenThumbs'>;

const DEFAULT_MIN = 0;
const DEFAULT_MAX = 100;
const DEFAULT_STEP = 1;
/** The Page keys move by this many steps unless `largeStep` is set. */
const DEFAULT_LARGE_STEP_FACTOR = 10;

const clamp = (value: number, lowest: number, highest: number): number => Math.min(Math.max(value, lowest), highest);

const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

const describe = (value: unknown): string => (typeof value === 'number' ? String(value) : typeof value);

const warning = (message: string): SliderIssue => ({ level: 'warning', message });

/**
 * The decimals of a number as it is written: `0.25` has 2, `1e-7` has 7.
 *
 * @param value - A finite number.
 * @returns How many digits follow the decimal point.
 */
function decimalsOf(value: number): number {
  const [mantissa = '', exponent = '0'] = String(value).split('e');
  const fraction = (mantissa.split('.')[1] ?? '').length;
  return Math.max(0, fraction - Number(exponent));
}

const roundTo = (value: number, decimals: number): number => Number(value.toFixed(Math.min(decimals, 100)));

/**
 * Repairs the scale props so every later calculation works on finite numbers with `min < max` and `step > 0`.
 * Pure. A bad number is replaced by its default (`max <= min` becomes `max = min + 1`) and reported as a warning;
 * nothing throws.
 *
 * @param input - `min`, `max`, `step`, `largeStep` and `minStepsBetweenThumbs` as the author gave them.
 * @returns The repaired scale, the grid maths it needs and the warnings.
 */
export function resolveSliderScale(input: SliderScaleInput): SliderScale {
  const issues: SliderIssue[] = [];
  const pick = (name: string, value: number | undefined, fallback: number, valid: (n: number) => boolean): number => {
    if (value === undefined) return fallback;
    if (isFiniteNumber(value) && valid(value)) return value;
    issues.push(warning(`CocoKits: the Slider \`${name}\` is ${String(value)}; using ${String(fallback)}.`));
    return fallback;
  };
  const min = pick('min', input.min, DEFAULT_MIN, () => true);
  let max = pick('max', input.max, DEFAULT_MAX, () => true);
  const step = pick('step', input.step, DEFAULT_STEP, (n) => n > 0);
  if (max <= min) {
    issues.push(
      warning(`CocoKits: the Slider \`max\` (${String(max)}) is not above \`min\` (${String(min)}); using min + 1.`),
    );
    max = min + 1;
  }
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const largeStep = pick(
    'largeStep',
    input.largeStep,
    roundTo(step * DEFAULT_LARGE_STEP_FACTOR, decimals),
    (n) => n > 0,
  );
  const minSteps = pick('minStepsBetweenThumbs', input.minStepsBetweenThumbs, 0, (n) => n >= 0);
  // The ratio is rounded first: (0.3 - 0) / 0.1 is 2.9999999999999996 and must still count three steps.
  const lastSteps = Math.floor(roundTo((max - min) / step, 9));
  return {
    min,
    max,
    step,
    largeStep,
    gap: roundTo(minSteps * step, decimals),
    decimals,
    last: roundTo(min + lastSteps * step, decimals),
    issues,
  };
}

/**
 * Snaps a number to the grid `min + n × step`, clamps it to `min` and the last grid point at or below `max`, and
 * rounds it to the decimals of `step` and `min`, so `0.1 × 3` is `0.3`.
 *
 * @param value - A finite number.
 * @param scale - The scale from {@link resolveSliderScale}.
 * @returns The allowed value closest to `value`.
 */
export function snapSliderValue(value: number, scale: SliderScale): number {
  const lastSteps = Math.round((scale.last - scale.min) / scale.step);
  const steps = clamp(Math.round(roundTo((value - scale.min) / scale.step, 9)), 0, lastSteps);
  return roundTo(scale.min + steps * scale.step, scale.decimals);
}

/**
 * The lowest and highest value one thumb may take now: its neighbour, plus or minus the gap, limits it in a range.
 * These are the `min` and `max` of its native input.
 *
 * @param values - The shown values, one or two.
 * @param index - The thumb.
 * @param scale - The scale.
 * @returns The limits of the thumb.
 */
export function getSliderLimits(values: readonly number[], index: SliderThumbIndex, scale: SliderScale): SliderLimits {
  const [start = scale.min, end = scale.last] = values;
  if (values.length < 2) return { min: scale.min, max: scale.last };
  return index === 0
    ? { min: scale.min, max: roundTo(end - scale.gap, scale.decimals) }
    : { min: roundTo(start + scale.gap, scale.decimals), max: scale.last };
}

/**
 * Moves one thumb to the allowed value closest to `desired`, inside the limits its neighbour sets. The thumbs
 * never cross. Pure: the list is not changed.
 *
 * @param values - The shown values, one or two.
 * @param index - The thumb to move.
 * @param desired - The wanted number, on or off the grid.
 * @param scale - The scale.
 * @returns The new values; the same numbers when the thumb cannot move.
 */
export function setSliderThumb(
  values: readonly number[],
  index: SliderThumbIndex,
  desired: number,
  scale: SliderScale,
): number[] {
  const limits = getSliderLimits(values, index, scale);
  const next = [...values];
  next[index] = clamp(snapSliderValue(desired, scale), limits.min, limits.max);
  return next;
}

/** The shown value and what was repaired to get it. */
export interface SliderNormalizedValue {
  /** The value to show: a number, or a sorted pair on the grid with the gap kept. */
  readonly value: SliderValue;
  /** The warnings and errors; empty when the value was already fine. */
  readonly issues: readonly SliderIssue[];
}

function normalizePair(raw: readonly unknown[], scale: SliderScale): SliderNormalizedValue {
  const finite = raw.every(isFiniteNumber);
  let start = isFiniteNumber(raw[0]) ? snapSliderValue(raw[0], scale) : scale.min;
  let end = isFiniteNumber(raw[1]) ? snapSliderValue(raw[1], scale) : scale.last;
  if (start > end) [start, end] = [end, start];
  // The start wins: it is clamped first, then the end follows it.
  start = clamp(start, scale.min, Math.max(scale.min, roundTo(scale.last - scale.gap, scale.decimals)));
  end = clamp(end, roundTo(start + scale.gap, scale.decimals), scale.last);
  return {
    value: [start, end],
    issues: finite ? [] : [warning('CocoKits: a Slider value has a number that is not finite; using `min` and `max`.')],
  };
}

/**
 * Turns the value from outside (a prop, a model, a form write) into the value to show. Nothing is emitted for the
 * difference. The shape of the value picks the mode: a number is one thumb, a pair is a range.
 *
 * - A number is snapped and clamped; a pair is sorted, snapped, and kept `minStepsBetweenThumbs × step` apart (the
 *   start wins).
 * - A number that is not finite is `min` (in a pair: the start is `min`, the end `max`) with a warning.
 * - `undefined` and `null` are one thumb at `min`. An array that is not a pair is one thumb at `min` with an error.
 *
 * @param raw - The value as given; anything.
 * @param scale - The scale from {@link resolveSliderScale}.
 * @returns The value to show and the issues found.
 */
export function normalizeSliderValue(raw: unknown, scale: SliderScale): SliderNormalizedValue {
  if (Array.isArray(raw)) {
    if (raw.length === 2) return normalizePair(raw, scale);
    return {
      value: scale.min,
      issues: [
        {
          level: 'error',
          message: `CocoKits: a range Slider value is a pair [start, end]; got ${String(raw.length)} numbers. Pass a number for one thumb or a pair for two.`,
        },
      ],
    };
  }
  if (raw === undefined || raw === null) return { value: scale.min, issues: [] };
  if (isFiniteNumber(raw)) return { value: snapSliderValue(raw, scale), issues: [] };
  return {
    value: scale.min,
    issues: [warning(`CocoKits: the Slider value (${describe(raw)}) is not a finite number; using \`min\`.`)],
  };
}

/**
 * The numbers of a value, in thumb order.
 *
 * @param value - A number or a pair.
 * @returns One or two numbers.
 */
export const sliderValues = (value: SliderValue): readonly number[] => (typeof value === 'number' ? [value] : value);

/**
 * Builds the value from the numbers of the thumbs.
 *
 * @param values - One or two numbers, in thumb order.
 * @returns A number for one, a pair for two.
 */
export function toSliderValue(values: readonly number[]): SliderValue {
  const [start = 0, end] = values;
  return end === undefined ? start : [start, end];
}

/**
 * Compares two values: the same mode and the same numbers.
 *
 * @param a - A value.
 * @param b - Another value.
 * @returns `true` when nothing differs.
 */
export function isSameSliderValue(a: SliderValue, b: SliderValue): boolean {
  const left = sliderValues(a);
  const right = sliderValues(b);
  return typeof a === typeof b && left.length === right.length && left.every((n, i) => n === right[i]);
}
