import { toCalendarDate, withDatePart, type DateRange } from '@cocokits/cdk/date';
import {
  YEARS_PER_PAGE,
  clampDate,
  compareDays,
  dayKey,
  displayDay,
  monthStart,
  nativeDay,
  startOfDay,
} from './calendar-dates';
import { moveFocusedDate } from './calendar-keymap';
import { buildLayout, monthCount, resolveVisibleStart } from './calendar-layout';
import type {
  CalendarCellState,
  CalendarEvent,
  CalendarState,
  CalendarTransition,
  CalendarValue,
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
  const preview = state.anchor != null && (state.view ?? 'day') === 'day';
  return {
    focusedDate,
    ...(compareDays(visible, resolveVisibleStart(state)) === 0 ? {} : { visibleStart: visible }),
    ...(preview ? { preview: focusedDate } : {}),
  };
}

function pick(state: CalendarState, cell: CalendarCellState): CalendarTransition {
  const date = startOfDay(cell.date);
  const moved = focusMove(state, date);
  if (cell.unavailable || state.readonly === true) return moved;
  if (state.selection === 'single') {
    const current = state.value instanceof Date ? state.value : null;
    if (current !== null && dayKey(current) === dayKey(date)) return moved;
    return { ...moved, value: withDatePart(current, toCalendarDate(date)) };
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
  const view = state.view ?? 'day';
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

function page(state: CalendarState, direction: 1 | -1): CalendarTransition {
  const layout = buildLayout(state);
  if (state.disabled === true || (direction < 0 ? layout.prevDisabled : layout.nextDisabled)) return {};
  const view = state.view ?? 'day';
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
  return (state.view ?? 'day') === 'day' ? pick(state, cell) : openPeriod(state, cell);
}

function preview(state: CalendarState, date: Date): CalendarTransition {
  const current = state.preview ?? state.anchor;
  const active = state.anchor != null && (state.view ?? 'day') === 'day';
  return active && current != null && dayKey(date) !== dayKey(current) ? { preview: startOfDay(date) } : {};
}

function toggleView(state: CalendarState): CalendarTransition {
  return {
    view: (state.view ?? 'day') === 'day' ? 'year' : 'day',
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
 * - The view trigger opens the year view from the day view, and returns to the day view from the others.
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
