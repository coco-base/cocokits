'use client';

import { createContext, useContext, type Context } from 'react';
import type {
  DatePickerContext as DatePickerMachineContext,
  DatePickerFacts,
  DatePickerPosition,
} from '@cocokits/machines/date-picker';
import type { SegmentedFieldHandle } from '../internal/segmented-field';
import type {
  CalendarDateInput,
  CalendarChangeDetails,
  CalendarDay,
  CalendarDayConfig,
  CalendarView,
  DateRange,
} from '../calendar';

/** What the Calendar part of the picker gives its Calendar. */
export interface DatePickerCalendarModel {
  /** The value shown in the calendar. */
  readonly value: Date | DateRange | null;
  readonly min: CalendarDateInput | null | undefined;
  readonly max: CalendarDateInput | null | undefined;
  readonly isDateUnavailable: ((date: Date) => boolean) | undefined;
  readonly dayConfig: ((day: CalendarDay) => CalendarDayConfig | undefined) | undefined;
  /** The start date of the calendar: the value (a range: its start), else the author's start date. */
  readonly defaultFocusedValue: CalendarDateInput | undefined;
  readonly defaultView: CalendarView | undefined;
  /** The finest view; the Date picker only. */
  readonly minView: CalendarView | undefined;
  readonly numberOfMonths: number | undefined;
  readonly pagedNavigation: boolean | undefined;
  readonly locale: string;
  readonly allowNonContiguousRanges: boolean | undefined;
  /** A day (a range: the second day) was picked in the calendar. */
  readonly onPick: (value: Date | DateRange, details: CalendarChangeDetails) => void;
  /** The day that is the value already was picked; the Date picker only. */
  readonly onPickedAgain: (event: Event) => void;
}

/** What the root gives its parts. */
export interface DatePickerContextValue {
  /** `true` for the Date range picker. */
  readonly range: boolean;
  /** The segment handle of each field; a Date picker uses `start` only. */
  readonly fields: Readonly<Record<DatePickerPosition, SegmentedFieldHandle>>;
  /** The machine context: the picker's facts, for the props of each part. */
  readonly machine: DatePickerMachineContext;
  /** The facts of the picker. */
  readonly facts: DatePickerFacts;
  /** The popup has closed and has returned the focus: the root looks whether the user left the picker. */
  readonly onClosed: () => void;
  /** What the calendar needs. */
  readonly calendar: DatePickerCalendarModel;
}

/** The context of the root. */
export const DatePickerContext: Context<DatePickerContextValue | null> = createContext<DatePickerContextValue | null>(
  null,
);

/** The context of one field: its segment handle. */
export const DatePickerFieldContext: Context<SegmentedFieldHandle | null> = createContext<SegmentedFieldHandle | null>(
  null,
);

/**
 * Reads the context of the root.
 *
 * @param part - The part that asks, for the error message, such as `DatePicker.Trigger`.
 * @returns The context.
 * @throws When the part is not inside a `DatePicker.Root` or a `DateRangePicker.Root`.
 */
export function useDatePickerContext(part: string): DatePickerContextValue {
  const context = useContext(DatePickerContext);
  if (context === null) {
    throw new Error(`CocoKits: <${part}> must be placed within <DatePicker.Root> or <DateRangePicker.Root>.`);
  }
  return context;
}

/**
 * Reads the context of the field a part is in.
 *
 * @param part - The part that asks, for the error message, such as `DatePicker.Segment`.
 * @returns The segment handle of the field.
 * @throws When the part is not inside a `DatePicker.Field`.
 */
export function useDatePickerFieldContext(part: string): SegmentedFieldHandle {
  const context = useContext(DatePickerFieldContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <DatePicker.Field>.`);
  return context;
}
