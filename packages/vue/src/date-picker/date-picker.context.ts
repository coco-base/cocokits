import { inject, type ComputedRef, type InjectionKey, type ShallowRef, type WritableComputedRef } from 'vue';
import type {
  DatePickerContext as DatePickerMachineContext,
  DatePickerFacts,
  DatePickerPosition,
} from '@cocokits/machines/date-picker';
import type { CalendarDateInput, CalendarDay, CalendarDayConfig, CalendarView, DateRange } from '../calendar';
import type { SegmentedFieldArgs, SegmentedFieldHandle } from '../internal/segmented-field.types';

/** What the Calendar part gives its Calendar. */
export interface DatePickerCalendarModel {
  /** The value shown in the calendar. */
  readonly value: Date | DateRange | null;
  readonly min: CalendarDateInput | null | undefined;
  readonly max: CalendarDateInput | null | undefined;
  readonly isDateUnavailable: ((date: Date) => boolean) | undefined;
  readonly dayConfig: ((day: CalendarDay) => CalendarDayConfig | undefined) | undefined;
  /** The start date of the calendar: the value (a range: its start), else the author's start date. */
  readonly defaultPlaceholder: CalendarDateInput | undefined;
  readonly defaultView: CalendarView | undefined;
  /** The finest view; a single picker only. */
  readonly minView: CalendarView | undefined;
  readonly numberOfMonths: number | undefined;
  readonly pagedNavigation: boolean | undefined;
  readonly locale: string;
  readonly allowNonContiguousRanges: boolean | undefined;
}

/** What a Field gives its segment engine: the callbacks of the picker, bound to one side. */
export type DatePickerFieldHooks = Pick<SegmentedFieldArgs, 'onEdge' | 'onKeyDown' | 'onFocus' | 'onBlur'>;

/** What the root gives its parts. */
export interface DatePickerContextValue {
  /** `true` for the Date range picker. */
  readonly range: boolean;
  /** The machine context of the picker. */
  readonly machine: ComputedRef<DatePickerMachineContext>;
  /** The facts of the picker. */
  readonly facts: ComputedRef<DatePickerFacts>;
  /** The id of the hints and errors that describe the picker; they reach each field. */
  readonly describedBy: ComputedRef<string | undefined>;
  /** The model of one field: its side of the value, written by the user's typing. */
  readonly sideModel: (position: DatePickerPosition) => WritableComputedRef<Date | null>;
  /** The callbacks of the picker for the field of one side. */
  readonly fieldHooks: (position: DatePickerPosition) => DatePickerFieldHooks;
  /** Tells the root a field exists; returns the function that withdraws it. */
  readonly registerField: (position: DatePickerPosition, handle: SegmentedFieldHandle) => () => void;
  /** The element the popup lines up with: the box of the Form field, else the root. */
  readonly anchor: ComputedRef<Element | undefined>;
  /** The focus entering the popup. */
  readonly onContentFocusin: (event: FocusEvent) => void;
  /** The focus leaving the popup. */
  readonly onContentFocusout: (event: FocusEvent) => void;
  /** The popup has closed and has returned the focus: the root looks whether the user left the picker. */
  readonly onContentClosed: () => void;
  /** The root element of the calendar in the popup; `null` while there is none. */
  readonly calendarElement: ShallowRef<Element | null>;
  /** What the Calendar part needs. */
  readonly calendar: ComputedRef<DatePickerCalendarModel>;
  /** A day (a range: the second day) was picked in the calendar. */
  readonly onPick: (value: Date | DateRange) => void;
}

/** Injection key of the root context. Not exported from any entry point. */
export const DATE_PICKER_KEY: InjectionKey<DatePickerContextValue> = Symbol('cck-date-picker');

/**
 * Reads the context of the root.
 *
 * @param part - The part that asks, for the error message, such as `DatePickerTrigger`.
 * @returns The context.
 * @throws When the part is not inside a `DatePickerRoot` or a `DateRangePickerRoot`.
 */
export function useDatePickerContext(part: string): DatePickerContextValue {
  const context = inject(DATE_PICKER_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <DatePickerRoot> or <DateRangePickerRoot>.`);
  return context;
}
