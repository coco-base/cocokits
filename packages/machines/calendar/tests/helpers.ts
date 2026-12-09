import { vi } from 'vitest';
import {
  buildLayout,
  getCalendarProps,
  transitionCalendar,
  type CalendarCellState,
  type CalendarCellTriggerProps,
  type CalendarEvent,
  type CalendarState,
  type CalendarTransition,
} from '../index';

/** A local-midnight date from an ISO day. */
export const day = (iso: string): Date => {
  const [year, month, date] = iso.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, date);
};

/** The `YYYY-MM-DD` of a local date. */
export const iso = (date: Date): string =>
  `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** A value that a test knows exists; fails the test when it does not. */
export const def = <T>(value: T | null | undefined): T => {
  if (value === undefined || value === null) throw new Error('expected a value');
  return value;
};

export const state = (over: Partial<CalendarState> = {}): CalendarState => ({
  id: 'cal',
  selection: 'single',
  locale: 'en-US',
  focusedDate: day('2026-12-05'),
  today: day('2026-12-06'),
  ...over,
});

/** Applies the part of a transition that the adapter stores into the state. */
export const apply = (current: CalendarState, change: CalendarTransition): CalendarState => ({
  ...current,
  ...(change.focusedDate === undefined ? {} : { focusedDate: change.focusedDate }),
  ...(change.visibleStart === undefined ? {} : { visibleStart: change.visibleStart }),
  ...(change.view === undefined ? {} : { view: change.view }),
  ...(change.anchor === undefined ? {} : { anchor: change.anchor }),
  ...(change.preview === undefined ? {} : { preview: change.preview }),
  ...(change.value === undefined ? {} : { value: change.value }),
});

/** Sends an event and applies the result. */
export const run = (
  current: CalendarState,
  event: CalendarEvent,
): { state: CalendarState; change: CalendarTransition } => {
  const change = transitionCalendar(current, event);
  return { state: apply(current, change), change };
};

const event = new Event('x');
export const press = (current: CalendarState, key: string, shiftKey = false): CalendarState =>
  run(current, { type: 'CELL.KEY', key, shiftKey, event }).state;
export const click = (current: CalendarState, iso$: string): ReturnType<typeof run> =>
  run(current, { type: 'CELL.CLICK', date: day(iso$), event });

/** Every cell of the layout, flat. */
export const cells = (current: CalendarState): readonly CalendarCellState[] =>
  buildLayout(current).grids.flatMap((grid) => grid.weeks.flat());

export const cellAt = (current: CalendarState, iso$: string): CalendarCellState => {
  const found = cells(current).find((cell) => iso(cell.date) === iso$ && !cell.outsideMonth);
  if (found === undefined) throw new Error(`no cell ${iso$}`);
  return found;
};

export const triggerAt = (current: CalendarState, iso$: string): CalendarCellTriggerProps => {
  const parts = getCalendarProps(current, vi.fn());
  return parts.cellTrigger(cellAt(current, iso$));
};

export const focused = (current: CalendarState): string => iso(current.focusedDate);
