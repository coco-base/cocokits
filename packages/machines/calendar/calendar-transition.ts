import { toCalendarDate, withDatePart, type DateRange } from '@cocokits/cdk/date';
import {
  YEARS_PER_PAGE,
  clampDate,
  compareDays,
  dayKey,
  displayDay,
  monthStart,
  nativeDay,
  shownView,
  startOfDay,
  yearStart,
} from './calendar-dates';
import { moveFocusedDate } from './calendar-keymap';
import { buildLayout, monthCount, resolveVisibleStart } from './calendar-layout';
import type {
  CalendarCellState,
  CalendarEvent,
  CalendarState,
  CalendarTransition,
  CalendarValue,
  CalendarView,
} from './calendar.types';

/**
 * The date the calendar starts on: the value (a range: its start), else the start date, else today. It is clamped to
 * `min` and `max`.
 *
 * @param input - The value, the start date the author gives, today, and the bounds.
 * @returns The focused date at local midnight.
 */
export function getInitialFocusedDate(input: {
  readonly value?: CalendarValue | undefined;
  readonly startAt?: Date | null | undefined;
  readonly today: Date;
  readonly min?: Date | null | undefined;
  readonly max?: Date | null | undefined;
}): Date {
  const value = input.value == null ? null : input.value instanceof Date ? input.value : input.value.start;
  return clampDate(startOfDay(value ?? input.startAt ?? input.today), input.min, input.max);
}

function findCell(state: CalendarState, date: Date): CalendarCellState | undefined {
  const cells = buildLayout(state).grids.flatMap((grid) => grid.weeks.flat());
  const key = dayKey(date);
  const matches = cells.filter((cell) => dayKey(cell.date) === key);
  return matches.find((cell) => !cell.outsideMonth) ?? matches[0];
}

function focusMove(state: CalendarState, focusedDate: Date): CalendarTransition {
  if (dayKey(focusedDate) === dayKey(state.focusedDate)) return {};
  const next = { ...state, focusedDate };
  const visible = resolveVisibleStart(next);
  const preview = state.anchor != null && shownView(state) === 'day';
  return {
    focusedDate,
    ...(compareDays(visible, resolveVisibleStart(state)) === 0 ? {} : { visibleStart: visible }),
    ...(preview ? { preview: focusedDate } : {}),
  };
}

/** The day a single calendar holds, or `null`. */
const heldDay = (state: CalendarState): Date | null => (state.value instanceof Date ? state.value : null);

/** Whether the value is the day of the cell, or lies in its month or year. */
function holdsCell(state: CalendarState, cell: CalendarCellState): boolean {
  const current = heldDay(state);
  if (current === null) return false;
  if (cell.view === 'day') return dayKey(current) === dayKey(cell.date);
  const held = displayDay(current, state.locale);
  const target = displayDay(cell.date, state.locale);
  return held.year === target.year && (cell.view === 'year' || held.month === target.month);
}

function pick(state: CalendarState, cell: CalendarCellState): CalendarTransition {
  const date = startOfDay(cell.date);
  const moved = focusMove(state, date);
  if (cell.unavailable || state.readonly === true) return moved;
  if (state.selection === 'single') {
    if (holdsCell(state, cell)) return moved;
    return { ...moved, value: withDatePart(heldDay(state), toCalendarDate(date)) };
  }
  if (state.anchor == null) return { ...moved, anchor: date, preview: date };
  const anchor = startOfDay(state.anchor);
  const [first, last] = compareDays(anchor, date) <= 0 ? [anchor, date] : [date, anchor];
  const old = state.value != null && !(state.value instanceof Date) ? state.value : null;
  const value: DateRange = {
    start: withDatePart(old?.start ?? null, toCalendarDate(first)),
    end: withDatePart(old?.end ?? null, toCalendarDate(last)),
  };
  return { ...moved, value, anchor: null, preview: null };
}

function openPeriod(state: CalendarState, cell: CalendarCellState): CalendarTransition {
  const view = shownView(state);
  const day = displayDay(state.focusedDate, state.locale);
  const target = displayDay(cell.date, state.locale);
  const next = view === 'year' ? day.set({ year: target.year }) : day.set({ year: target.year, month: target.month });
  const focusedDate = clampDate(nativeDay(next), state.min, state.max);
  return {
    focusedDate,
    view: view === 'year' ? 'month' : 'day',
    visibleStart: nativeDay(monthStart(displayDay(focusedDate, state.locale))),
  };
}

function pickPeriod(state: CalendarState, cell: CalendarCellState): CalendarTransition {
  const day = displayDay(state.focusedDate, state.locale);
  const target = displayDay(cell.date, state.locale);
  const focused = day.set(cell.view === 'year' ? { year: target.year } : { year: target.year, month: target.month });
  const moved = focusMove(state, clampDate(nativeDay(focused), state.min, state.max));
  if (state.readonly === true || holdsCell(state, cell)) return moved;
  const first = cell.view === 'year' ? yearStart(target) : monthStart(target);
  const date = clampDate(nativeDay(first), state.min, state.max);
  return { ...moved, value: withDatePart(heldDay(state), toCalendarDate(date)) };
}

function page(state: CalendarState, direction: 1 | -1): CalendarTransition {
  const layout = buildLayout(state);
  if (state.disabled === true || (direction < 0 ? layout.prevDisabled : layout.nextDisabled)) return {};
  const view = shownView(state);
  const day = displayDay(state.focusedDate, state.locale);
  if (view === 'month')
    return { focusedDate: clampDate(nativeDay(day.add({ years: direction })), state.min, state.max) };
  if (view === 'year') {
    const moved = day.add({ years: direction * YEARS_PER_PAGE });
    return { focusedDate: clampDate(nativeDay(moved), state.min, state.max) };
  }
  const step = direction * (state.pagedNavigation === true ? monthCount(state) : 1);
  const start = nativeDay(monthStart(displayDay(resolveVisibleStart(state), state.locale)).add({ months: step }));
  const focusedDate = clampDate(nativeDay(day.add({ months: step })), state.min, state.max);
  return {
    focusedDate,
    visibleStart: resolveVisibleStart({ ...state, focusedDate, visibleStart: start }),
  };
}

function click(state: CalendarState, date: Date): CalendarTransition {
  const cell = findCell(state, date);
  if (cell === undefined || cell.disabled) return {};
  const view = shownView(state);
  if (view === 'day') return pick(state, cell);
  return view === (state.minView ?? 'day') ? pickPeriod(state, cell) : openPeriod(state, cell);
}

/**
 * Whether an event picks the day, or with `minView` the month or the year, that a single calendar holds already. The
 * calendar changes and reports nothing for it. A picker around it closes all the same, because the user made a choice.
 *
 * @param state - The calendar state before the event.
 * @param event - The event a handler sent.
 * @returns Whether the user picked the value again.
 * @internal
 */
export function isPickedAgain(state: CalendarState, event: CalendarEvent): boolean {
  if (event.type !== 'CELL.CLICK' || state.selection !== 'single') return false;
  if (state.disabled === true || state.readonly === true) return false;
  const cell = findCell(state, event.date);
  if (cell === undefined || cell.disabled || cell.unavailable) return false;
  return cell.view === (state.minView ?? 'day') && holdsCell(state, cell);
}

function preview(state: CalendarState, date: Date): CalendarTransition {
  const current = state.preview ?? state.anchor;
  const active = state.anchor != null && shownView(state) === 'day';
  return active && current != null && dayKey(date) !== dayKey(current) ? { preview: startOfDay(date) } : {};
}

function nextView(view: CalendarView, minView: CalendarView): CalendarView {
  if (view === 'day' || (view === 'month' && minView === 'month')) return 'year';
  return minView === 'month' ? 'month' : 'day';
}

function toggleView(state: CalendarState): CalendarTransition {
  const view = shownView(state);
  const minView = state.minView ?? 'day';
  if (minView === 'year') return {};
  return {
    view: nextView(view, minView),
    visibleStart: nativeDay(monthStart(displayDay(state.focusedDate, state.locale))),
  };
}

/**
 * Computes what the adapter does after an event. Pure.
 *
 * - A click on a day selects it (single), or sets the anchor or the end of a range; on a year or a month it opens the
 *   next view; on an unavailable day it only moves the focused date.
 * - A key moves the focused date by the rules of the keymap; paging moves the visible months.
 * - Previous and next page by month, year or 24 years; they do nothing at `min` and `max`.
 * - A click on a month or year in the `minView` view sets the value to the first day of it (time kept, clamped).
 * - The view trigger opens the year view from the day view, and returns to the day view from the others (to the
 *   month view when `minView` is `month`); it does nothing when `minView` is `year`.
 * - Escape drops the anchor of a range.
 *
 * @param state - The calendar state.
 * @param event - The event a handler sent.
 * @returns The changes; empty when nothing changes.
 */
export function transitionCalendar(state: CalendarState, event: CalendarEvent): CalendarTransition {
  if (state.disabled === true) return {};
  switch (event.type) {
    case 'CELL.CLICK':
      return click(state, event.date);
    case 'CELL.PREVIEW':
      return preview(state, event.date);
    case 'CELL.KEY':
      return focusMove(state, moveFocusedDate(state, event.key, event.shiftKey));
    case 'PREV.CLICK':
      return page(state, -1);
    case 'NEXT.CLICK':
      return page(state, 1);
    case 'VIEW.CLICK':
      return toggleView(state);
    case 'ROOT.ESCAPE':
      return state.anchor == null ? {} : { anchor: null, preview: null };
  }
}
