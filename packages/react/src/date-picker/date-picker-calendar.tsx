'use client';

import type { ReactElement } from 'react';
import { CalendarRoot, RangeCalendarRoot, type DateRange } from '../calendar';
import { PickedAgainContext } from '../internal/calendar-host';
import { OwnedStateContext } from '../internal/owned-state';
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
  };
  if (range) {
    return (
      <OwnedStateContext value>
        <RangeCalendarRoot
          {...shared}
          value={calendar.value as DateRange | null}
          allowNonContiguousRanges={calendar.allowNonContiguousRanges}
          onValueChange={calendar.onPick}
        >
          {children}
        </RangeCalendarRoot>
      </OwnedStateContext>
    );
  }
  return (
    <PickedAgainContext value={calendar.onPickedAgain}>
      <OwnedStateContext value>
        <CalendarRoot
          {...shared}
          minView={calendar.minView}
          value={calendar.value as Date | null}
          onValueChange={calendar.onPick}
        >
          {children}
        </CalendarRoot>
      </OwnedStateContext>
    </PickedAgainContext>
  );
}

/**
 * The calendar in the popup: a `Calendar.Root`, or a `RangeCalendar.Root` in a range picker, bound to the value and
 * to the options of the picker. Without children it draws the default layout of the calendar; write the `Calendar`
 * parts as its children to change it.
 *
 * Picking a day sets the value and, with `closeOnSelect`, closes the popup. Picking the selected day again changes no
 * value, and closes the popup too. The calendar starts on the value, else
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
