import { isWeekend, type DayOfWeek } from '@cocokits/cdk/date';
import { addDays, dayKey, displayDay, isoOf, startOfDay } from './calendar-dates';
import type { CalendarDay, CalendarDayConfig, CalendarState } from './calendar.types';

/** The `{ date, iso, weekday, weekend }` a `dayConfig` function gets. */
export function dayInfo(state: Pick<CalendarState, 'locale'>, date: Date): CalendarDay {
  const midnight = startOfDay(date);
  return {
    date: midnight,
    iso: isoOf(midnight),
    weekday: midnight.getDay() as DayOfWeek,
    weekend: isWeekend(displayDay(midnight, state.locale), state.locale),
  };
}

/** The day config of a day, from `dayConfig`. */
export function configOf(state: CalendarState, date: Date): CalendarDayConfig | undefined {
  return state.dayConfig?.(dayInfo(state, date));
}

/** Whether the function or the day config blocks the day. */
export function isUnavailableDay(state: CalendarState, date: Date, config?: CalendarDayConfig): boolean {
  return (
    state.isDateUnavailable?.(startOfDay(date)) === true || (config ?? configOf(state, date))?.unavailable === true
  );
}

/** The first and last day that are shown as the value, as day keys; `null` for no value. */
export function selectionBounds(state: CalendarState): { readonly start: number; readonly end: number } | null {
  if (state.selection === 'range') {
    if (state.anchor != null) {
      const a = dayKey(state.anchor);
      const b = dayKey(state.preview ?? state.anchor);
      return { start: Math.min(a, b), end: Math.max(a, b) };
    }
    const value = state.value;
    if (value == null || value instanceof Date) return null;
    return { start: dayKey(value.start), end: dayKey(value.end) };
  }
  const value = state.value;
  if (value == null || !(value instanceof Date)) return null;
  return { start: dayKey(value), end: dayKey(value) };
}

/** The nearest unavailable day on each side of the anchor, as day keys: days beyond them cannot end a range. */
export function rangeLimits(
  state: CalendarState,
  from: Date,
  to: Date,
): { readonly lo?: number; readonly hi?: number } {
  if (state.selection !== 'range' || state.anchor == null || state.allowNonContiguousRanges === true) return {};
  const anchor = startOfDay(state.anchor);
  let hi: number | undefined;
  let lo: number | undefined;
  for (let day = addDays(anchor, 1); dayKey(day) <= dayKey(to); day = addDays(day, 1)) {
    if (isUnavailableDay(state, day)) {
      hi = dayKey(day);
      break;
    }
  }
  for (let day = addDays(anchor, -1); dayKey(day) >= dayKey(from); day = addDays(day, -1)) {
    if (isUnavailableDay(state, day)) {
      lo = dayKey(day);
      break;
    }
  }
  return { ...(hi === undefined ? {} : { hi }), ...(lo === undefined ? {} : { lo }) };
}

/** Whether a range limit makes the day unpickable. */
export function beyondLimits(limits: { readonly lo?: number; readonly hi?: number }, date: Date): boolean {
  const key = dayKey(date);
  return (limits.hi !== undefined && key > limits.hi) || (limits.lo !== undefined && key < limits.lo);
}
