'use client';

import { createContext, useContext, type Context } from 'react';
import type {
  CalendarCellState,
  CalendarGridState,
  CalendarParts,
  CalendarView,
  CalendarWeekdayState,
} from '@cocokits/machines/calendar';

/** What the Root gives its parts. */
export interface CalendarContextValue {
  /** The props of every part, computed once per render of the Root. */
  readonly parts: CalendarParts;
  /** The shown view. */
  readonly view: CalendarView;
  /** Whether the calendar is disabled. */
  readonly disabled: boolean;
  /** Whether the calendar is read-only. */
  readonly readOnly: boolean;
}

/** The throw of a part that is placed outside the part that provides its context. */
function outside(part: string, owner: string): Error {
  return new Error(`CocoKits: <${part}> must be placed within <${owner}>.`);
}

/** Provides the Root context. */
export const CalendarContext: Context<CalendarContextValue | null> = createContext<CalendarContextValue | null>(null);
/** Provides the grid that a `Calendar.Grid` draws. */
export const CalendarGridContext: Context<CalendarGridState | null> = createContext<CalendarGridState | null>(null);
/** Provides the weekday that a `Calendar.GridHead` draws a head cell for. */
export const CalendarWeekdayContext: Context<CalendarWeekdayState | null> = createContext<CalendarWeekdayState | null>(
  null,
);
/** Provides the cell that a `Calendar.GridBody` draws. */
export const CalendarCellContext: Context<CalendarCellState | null> = createContext<CalendarCellState | null>(null);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `Calendar.Header`.
 * @returns The context.
 * @throws When the part is not inside a `Calendar.Root`.
 */
export function useCalendarContext(part: string): CalendarContextValue {
  const value = useContext(CalendarContext);
  if (value === null) throw outside(part, 'Calendar.Root');
  return value;
}

/** Reads the grid of the nearest `Calendar.Grid`; throws when the part is outside one. */
export function useCalendarGridContext(part: string): CalendarGridState {
  const value = useContext(CalendarGridContext);
  if (value === null) throw outside(part, 'Calendar.Grid');
  return value;
}

/** Reads the weekday of the nearest `Calendar.GridHead`; throws when the part is outside one. */
export function useCalendarWeekdayContext(part: string): CalendarWeekdayState {
  const value = useContext(CalendarWeekdayContext);
  if (value === null) throw outside(part, 'Calendar.GridHead');
  return value;
}

/** Reads the cell of the nearest `Calendar.GridBody`; throws when the part is outside one. */
export function useCalendarCellContext(part: string): CalendarCellState {
  const value = useContext(CalendarCellContext);
  if (value === null) throw outside(part, 'Calendar.GridBody');
  return value;
}
