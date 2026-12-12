import type { CalendarDate } from '@cocokits/cdk/date';
import {
  CELLS_PER_ROW,
  YEARS_PER_PAGE,
  clampDate,
  displayDay,
  firstDayOf,
  monthStart,
  shownView,
  nativeDay,
  pageStartYear,
} from './calendar-dates';
import type { CalendarKeyBinding, CalendarState, CalendarView } from './calendar.types';

const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] as const;

/**
 * The handled keys, as data. The meta keyboard table has one row per binding; Enter, Space and Tab are native
 * and not listed here. Keys move the focused date; the machine never sees the text direction (RTL is out of scope).
 */
export const calendarKeymap: readonly CalendarKeyBinding[] = [
  {
    keys: ['ArrowLeft', 'ArrowRight'],
    views: ['day'],
    part: 'cellTrigger',
    row: 'ArrowLeft / ArrowRight',
    context: 'day view',
  },
  {
    keys: ['ArrowUp', 'ArrowDown'],
    views: ['day'],
    part: 'cellTrigger',
    row: 'ArrowUp / ArrowDown',
    context: 'day view',
  },
  { keys: ['Home', 'End'], views: ['day'], part: 'cellTrigger', row: 'Home / End', context: 'day view' },
  { keys: ['PageUp', 'PageDown'], views: ['day'], part: 'cellTrigger', row: 'PageUp / PageDown', context: 'day view' },
  {
    keys: ['PageUp', 'PageDown'],
    views: ['day'],
    shift: true,
    part: 'cellTrigger',
    row: 'Shift+PageUp / Shift+PageDown',
    context: 'day view',
  },
  {
    keys: ['Escape'],
    views: ['day', 'month', 'year'],
    part: 'root',
    row: 'Escape',
    context: 'range with an anchor',
  },
  {
    keys: [...ARROWS],
    views: ['month', 'year'],
    part: 'cellTrigger',
    row: 'ArrowLeft / ArrowRight, ArrowUp / ArrowDown',
    context: 'month or year view',
  },
  {
    keys: ['Home', 'End'],
    views: ['month', 'year'],
    part: 'cellTrigger',
    row: 'Home / End',
    context: 'month or year view',
  },
  {
    keys: ['PageUp', 'PageDown'],
    views: ['month', 'year'],
    part: 'cellTrigger',
    row: 'PageUp / PageDown',
    context: 'month view; year view',
  },
  {
    keys: ['PageUp', 'PageDown'],
    views: ['month', 'year'],
    shift: true,
    part: 'cellTrigger',
    row: 'Shift+PageUp / Shift+PageDown',
    context: 'month view; year view',
  },
];

/**
 * Finds the binding of a key press.
 *
 * @param view - The shown view.
 * @param key - The `key` of the event.
 * @param shiftKey - Whether Shift is held.
 * @param part - The part that handles the key.
 * @returns The binding, or `undefined` when the key is not handled.
 */
export function findCalendarKeyBinding(
  view: CalendarView,
  key: string,
  shiftKey: boolean,
  part: CalendarKeyBinding['part'],
): CalendarKeyBinding | undefined {
  return calendarKeymap.find(
    (binding) =>
      binding.part === part &&
      binding.views.includes(view) &&
      binding.keys.includes(key) &&
      (binding.shift ?? false) === shiftKey,
  );
}

type MoveKind = 'step' | 'row' | 'edge' | 'page';

interface Move {
  /** `-1` for the key that goes back (Left, Up, PageUp, Home), `1` for the other. */
  readonly sign: 1 | -1;
  readonly kind: MoveKind;
  readonly shift: boolean;
}

const MOVES: Readonly<Record<string, { readonly sign: 1 | -1; readonly kind: MoveKind }>> = {
  ArrowLeft: { sign: -1, kind: 'step' },
  ArrowRight: { sign: 1, kind: 'step' },
  ArrowUp: { sign: -1, kind: 'row' },
  ArrowDown: { sign: 1, kind: 'row' },
  Home: { sign: -1, kind: 'edge' },
  End: { sign: 1, kind: 'edge' },
  PageUp: { sign: -1, kind: 'page' },
  PageDown: { sign: 1, kind: 'page' },
};

function dayTarget(state: CalendarState, day: CalendarDate, move: Move): CalendarDate {
  if (move.kind === 'page') return day.add(move.shift ? { years: move.sign } : { months: move.sign });
  if (move.kind === 'edge') {
    const offset = (nativeDay(day).getDay() - firstDayOf(state, monthStart(day)) + 7) % 7;
    return move.sign < 0 ? day.subtract({ days: offset }) : day.add({ days: 6 - offset });
  }
  return day.add({ days: move.kind === 'row' ? move.sign * 7 : move.sign });
}

function monthTarget(day: CalendarDate, move: Move): CalendarDate {
  if (move.kind === 'page') return day.add({ years: move.sign * (move.shift ? 10 : 1) });
  if (move.kind === 'edge') return day.set({ month: move.sign < 0 ? 1 : day.calendar.getMonthsInYear(day) });
  return day.add({ months: move.kind === 'row' ? move.sign * CELLS_PER_ROW : move.sign });
}

function yearTarget(day: CalendarDate, move: Move): CalendarDate {
  if (move.kind === 'page') return day.add({ years: move.sign * YEARS_PER_PAGE * (move.shift ? 10 : 1) });
  if (move.kind === 'edge') {
    const first = pageStartYear(day.year);
    return day.set({ year: move.sign < 0 ? first : first + YEARS_PER_PAGE - 1 });
  }
  return day.add({ years: move.kind === 'row' ? move.sign * CELLS_PER_ROW : move.sign });
}

/**
 * The focused date after a key, in the display calendar of the locale: a move by a month or year keeps the month
 * and the day number and clamps the day to the target month; the result is clamped to `min` and `max`.
 *
 * @param state - The calendar state.
 * @param key - A key of the keymap.
 * @param shiftKey - Whether Shift is held.
 * @returns The new focused date at local midnight.
 */
export function moveFocusedDate(state: CalendarState, key: string, shiftKey: boolean): Date {
  const view = shownView(state);
  const day = displayDay(state.focusedDate, state.locale);
  const base = MOVES[key];
  if (base === undefined) return state.focusedDate;
  const move: Move = { ...base, shift: shiftKey };
  const target =
    view === 'day' ? dayTarget(state, day, move) : view === 'month' ? monthTarget(day, move) : yearTarget(day, move);
  return clampDate(nativeDay(target), state.min, state.max);
}
