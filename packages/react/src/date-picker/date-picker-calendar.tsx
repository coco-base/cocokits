'use client';

import type { ReactElement } from 'react';
import { CalendarRoot } from '../calendar/calendar-root';
import type { DateRange } from '../calendar/calendar.types';
import { RangeCalendarRoot } from '../calendar/range-calendar-root';
import { useDatePickerContext } from './date-picker-context';
import type { DatePickerCalendarProps, DatePickerPart } from './date-picker.types';

function DatePickerCalendarImpl({ children }: DatePickerCalendarProps): ReactElement {
  const { range, calendar } = useDatePickerContext('DatePicker.Calendar');
  const shared = {
    min: calendar.min,
    max: calendar.max,
    isDateUnavailable: calendar.isDateUnavailable,
    dayConfig: calendar.dayConfig,
    defaultFocusedValue: calendar.defaultFocusedValue,
    defaultView: calendar.defaultView,
    numberOfMonths: calendar.numberOfMonths,
    pagedNavigation: calendar.pagedNavigation,
    locale: calendar.locale,
    // The calendar opens with the popup: focus goes to its focused day, in place of the popup's first control.
    autoFocus: true,
  };
  if (range) {
    return (
      <RangeCalendarRoot
        {...shared}
        value={calendar.value as DateRange | null}
        allowsNonContiguousRanges={calendar.allowsNonContiguousRanges}
        onValueChange={calendar.onPick}
      >
        {children}
      </RangeCalendarRoot>
    );
  }
  return (
    <CalendarRoot {...shared} value={calendar.value as Date | null} onValueChange={calendar.onPick}>
      {children}
    </CalendarRoot>
  );
}

/**
 * The calendar in the popup: a `Calendar.Root`, or a `RangeCalendar.Root` in a range picker, bound to the value and
 * to the options of the picker. Without children it draws the default layout of the calendar; write the `Calendar`
 * parts as its children to change it.
 *
 * Picking a day sets the value and, with `closeOnSelect`, closes the popup. The calendar starts on the value, else
 * on the start date, else on today, each time the popup opens.
 *
 * @example
 * <DatePicker.Calendar>
 *   <Calendar.Header>
 *     <Calendar.PrevTrigger />
 *     <Calendar.Heading />
 *     <Calendar.NextTrigger />
 *   </Calendar.Header>
 *   <Calendar.Grid />
 * </DatePicker.Calendar>
 * @cckPart calendar
 * @param props - The Calendar props.
 * @returns The rendered calendar.
 */
export const DatePickerCalendar: DatePickerPart<DatePickerCalendarProps> = Object.assign(DatePickerCalendarImpl, {
  displayName: 'DatePicker.Calendar',
});
