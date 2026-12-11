const MINUTE = 60;

/** The seconds in one unit of an interval text; a text with no unit counts in minutes. */
const UNIT_SECONDS: Readonly<Record<string, number>> = {
  '': MINUTE,
  h: 3600,
  hour: 3600,
  hours: 3600,
  m: 60,
  min: 60,
  minute: 60,
  minutes: 60,
  s: 1,
  second: 1,
  seconds: 1,
};

const INTERVAL_TEXT = /^(\d+(?:\.\d*)?|\.\d+)\s*([a-z]*)$/i;

/** The shortest interval: a step above zero and under one second counts as one second. */
const MIN_SECONDS = 1;

/**
 * Reads an interval as seconds. A finite number above zero is minutes. A text is a number with a unit, in any
 * letter case, decimals allowed: `h`, `hour`, `hours`, `m`, `min`, `minute`, `minutes`, `s`, `second` or `seconds`
 * (`'15m'`, `'1.5 hours'`, `'90 min'`, `'30s'`); a text with no unit is minutes. A step above zero and under one
 * second is one second.
 *
 * @param value - The interval from an author or a config; any value.
 * @returns The seconds, a whole number of at least 1, or `null` for a value that is not set: anything else, zero, a
 * negative, `NaN` and `Infinity` included.
 * @example
 * parseTimeInterval('1.5 hours'); // 5400
 * parseTimeInterval(45); // 2700
 */
export function parseTimeInterval(value: unknown): number | null {
  let seconds: number;
  if (typeof value === 'number') seconds = value * MINUTE;
  else if (typeof value === 'string') {
    const match = INTERVAL_TEXT.exec(value.trim());
    const unit = match?.[2]?.toLowerCase() ?? '';
    if (match === null || !Object.hasOwn(UNIT_SECONDS, unit)) return null;
    seconds = Number(match[1]) * (UNIT_SECONDS[unit] ?? MINUTE);
  } else return null;
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  return Math.max(MIN_SECONDS, Math.round(seconds));
}
