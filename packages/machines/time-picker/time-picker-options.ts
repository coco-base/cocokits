import { coerceDate, createTime, formatDate, toTime, type Time } from '@cocokits/cdk/date';
import { resolveHourCycle, type SegmentedFieldBound, type SegmentedFieldContext } from '../date-field';
import type { SelectItem } from '../select';
import type { TimeFieldGranularity } from '../time-field';
import { parseTimeInterval } from './time-picker-interval';
import type { TimePickerOption, TimePickerOptionConfig } from './time-picker.types';

/** The list has this many options at most before the development console says so. */
export const TIME_PICKER_MAX_GENERATED = 1440;

/** The step when nothing sets one: 30 minutes. */
export const DEFAULT_INTERVAL_SECONDS = 1800;

const DAY_SECONDS = 86_400;
const END_OF_DAY = 23 * 3600 + 59 * 60;
const TIME_TEXT = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;
const two = (number: number): string => String(number).padStart(2, '0');

const toSeconds = (time: Time): number => time.hour * 3600 + time.minute * 60 + time.second;

function fromSeconds(seconds: number): Time {
  return createTime(Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60);
}

/**
 * Reads a time of day from a `Date` (its local time), from `'HH:mm'` or `'HH:mm:ss'`, or from an ISO text.
 *
 * @param value - The value to read.
 * @returns The time, with no milliseconds, or `null` when it is none.
 */
export function parseTimeOfDay(value: SegmentedFieldBound): Time | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const text = TIME_TEXT.exec(value);
    if (text) {
      const [hour, minute, second] = [Number(text[1]), Number(text[2]), Number(text[3] ?? 0)];
      return hour < 24 && minute < 60 && second < 60 ? createTime(hour, minute, second) : null;
    }
  }
  const date = coerceDate(value);
  if (date === null) return null;
  const time = toTime(date);
  return createTime(time.hour, time.minute, time.second);
}

/**
 * The options of a generated list: a time every `intervalSeconds` from `min` to `max`, both included. When `min` is
 * after `max` the list holds the one option at `max`.
 *
 * @param min - The first time.
 * @param max - The last time allowed.
 * @param intervalSeconds - The step, at least 1.
 * @param label - The text of an option.
 * @returns The options, each with the key `HH-mm-ss`.
 */
export function generateTimeOptions(
  min: Time,
  max: Time,
  intervalSeconds: number,
  label: (time: Time) => string,
): SelectItem<Time>[] {
  const first = toSeconds(min);
  const last = toSeconds(max);
  if (first > last) return [toItem(max, label)];
  const items: SelectItem<Time>[] = [];
  for (let seconds = first; seconds <= last; seconds += intervalSeconds)
    items.push(toItem(fromSeconds(seconds), label));
  return items;
}

/** The key of an option: its time as `HH-mm-ss`, so the id made from it needs no escaping. */
const toKey = (time: Time): string => `${two(time.hour)}-${two(time.minute)}-${two(time.second)}`;

function toItem(time: Time, label: (time: Time) => string): SelectItem<Time> {
  return { key: toKey(time), value: time, label: label(time) };
}

/**
 * How many options a generated list holds, without building it.
 *
 * @param min - The first time.
 * @param max - The last time allowed.
 * @param intervalSeconds - The step.
 * @returns The count; 1 when `min` is after `max`.
 */
export function countGeneratedOptions(min: Time, max: Time, intervalSeconds: number): number {
  const span = toSeconds(max) - toSeconds(min);
  return span < 0 ? 1 : Math.min(DAY_SECONDS, Math.floor(span / intervalSeconds) + 1);
}

/**
 * The step of the list: the instance's, else the config's, else 30 minutes. A value that is not set (see
 * `parseTimeInterval`) falls to the next level.
 */
export function resolveIntervalSeconds(...levels: readonly unknown[]): number {
  for (const level of levels) {
    const seconds = parseTimeInterval(level);
    if (seconds !== null) return seconds;
  }
  return DEFAULT_INTERVAL_SECONDS;
}

/** The text of a generated option: hour and minute (and second) in the locale's digits, with the picker's hour cycle. */
export function createOptionLabel(
  context: Pick<SegmentedFieldContext, 'locale' | 'hourCycle'>,
  granularity: TimeFieldGranularity,
): (time: Time) => string {
  const twelve = resolveHourCycle(context) === 12;
  const options: Intl.DateTimeFormatOptions = {
    hour: twelve ? 'numeric' : '2-digit',
    minute: '2-digit',
    ...(granularity === 'second' ? { second: '2-digit' } : {}),
    hourCycle: twelve ? 'h12' : 'h23',
  };
  // A space is a normal space, so the server and the browser write the same text (as the segments do).
  return (time) => formatDate(time, context.locale, options).replace(/\s/g, ' ');
}

/** The first and the last time a generated list covers. */
export function listBounds(context: Pick<SegmentedFieldContext, 'min' | 'max'>): { min: Time; max: Time } {
  return {
    min: parseTimeOfDay(context.min) ?? createTime(0),
    max: parseTimeOfDay(context.max) ?? fromSeconds(END_OF_DAY),
  };
}

/** The times of the given options, in the given order; an option whose time is not a time is dropped. */
export function toOptionItems(options: readonly TimePickerOption[]): SelectItem<Time>[] {
  return options.flatMap((option, index) => {
    const time = parseTimeOfDay(option.value);
    // A key from the position, so two options of the same time stay two options.
    return time === null ? [] : [{ key: `${String(index)}-${toKey(time)}`, value: time, label: option.label }];
  });
}

/**
 * Whether two times are the same in the units the granularity shows: the hour at `'hour'`, hour and minute at
 * `'minute'`, hour, minute and second at `'second'`.
 */
export function sameTimeAt(granularity: TimeFieldGranularity): (a: Time, b: Time) => boolean {
  return (a, b) =>
    a.hour === b.hour &&
    (granularity === 'hour' || (a.minute === b.minute && (granularity !== 'second' || a.second === b.second)));
}

/**
 * The time an option stands for on a day, for `optionConfig`: zero in the units below the granularity.
 *
 * @param day - The day of the current value, or today.
 * @param time - The option's time.
 * @param granularity - The smallest unit shown.
 * @returns A new `Date`.
 */
export function optionDate(day: Date, time: Time, granularity: TimeFieldGranularity): Date {
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    time.hour,
    granularity === 'hour' ? 0 : time.minute,
    granularity === 'second' ? time.second : 0,
    0,
  );
}

/** Marks the options the config disables. */
export function applyOptionConfig(
  items: readonly SelectItem<Time>[],
  config: TimePickerOptionConfig | undefined,
  day: Date,
  granularity: TimeFieldGranularity,
): readonly SelectItem<Time>[] {
  if (config === undefined) return items;
  return items.map((item) => {
    const disabled = config({ value: optionDate(day, item.value, granularity), label: item.label ?? '' }).disabled;
    return disabled === true ? { ...item, disabled: true } : item;
  });
}
