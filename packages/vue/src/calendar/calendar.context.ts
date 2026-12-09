import { inject, type ComputedRef, type InjectionKey } from 'vue';
import type {
  CalendarCellState,
  CalendarGridState,
  CalendarParts,
  CalendarView,
  CalendarWeekdayState,
} from '@cocokits/machines/calendar';

/** What a root gives its parts. */
export interface CalendarContextValue {
  /** The props of every part, computed once per change of the state. */
  readonly parts: ComputedRef<CalendarParts>;
  /** The shown view. */
  readonly view: ComputedRef<CalendarView>;
  /** Whether the calendar is disabled. */
  readonly disabled: ComputedRef<boolean>;
  /** Whether the calendar is read-only. */
  readonly readonly: ComputedRef<boolean>;
}

/** The key of the root context. @internal */
export const CALENDAR_KEY: InjectionKey<CalendarContextValue> = Symbol('cck-calendar');
/** The key of the grid that a `CalendarGrid` draws. @internal */
export const CALENDAR_GRID_KEY: InjectionKey<ComputedRef<CalendarGridState>> = Symbol('cck-calendar-grid');
/** The key of the weekday that a `CalendarGridHead` draws. @internal */
export const CALENDAR_WEEKDAY_KEY: InjectionKey<ComputedRef<CalendarWeekdayState>> = Symbol('cck-calendar-weekday');
/** The key of the cell that a `CalendarGridBody` draws. @internal */
export const CALENDAR_CELL_KEY: InjectionKey<ComputedRef<CalendarCellState>> = Symbol('cck-calendar-cell');

/** Injects a context and throws, naming the part, when the part is outside the one that provides it. */
function need<T>(key: InjectionKey<T>, part: string, owner: string): T {
  const value = inject(key, undefined);
  if (value === undefined) throw new Error(`CocoKits: <${part}> must be placed within <${owner}>.`);
  return value;
}

/** Reads the context of the root; throws when the part is outside a `CalendarRoot` or a `RangeCalendarRoot`. */
export const useCalendarContext = (part: string): CalendarContextValue =>
  need(CALENDAR_KEY, part, 'CalendarRoot or RangeCalendarRoot');

/** Reads the grid of the nearest `CalendarGrid`; throws when the part is outside one. */
export const useCalendarGrid = (part: string): ComputedRef<CalendarGridState> =>
  need(CALENDAR_GRID_KEY, part, 'CalendarGrid');

/** Reads the weekday of the nearest `CalendarGridHead`; throws when the part is outside one. */
export const useCalendarWeekday = (part: string): ComputedRef<CalendarWeekdayState> =>
  need(CALENDAR_WEEKDAY_KEY, part, 'CalendarGridHead');

/** Reads the cell of the nearest `CalendarGridBody`; throws when the part is outside one. */
export const useCalendarCell = (part: string): ComputedRef<CalendarCellState> =>
  need(CALENDAR_CELL_KEY, part, 'CalendarGridBody');
