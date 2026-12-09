'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import { useMergedRef } from '../internal/use-merged-ref';
import { CalendarHeadCell } from './calendar-head-cell';
import { CalendarWeekdayContext, useCalendarContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarGridHeadProps, CalendarPart } from './calendar.types';

function CalendarGridHeadImpl({ ref, children, ...rest }: CalendarGridHeadProps): ReactElement | null {
  const { parts, view } = useCalendarContext('Calendar.GridHead');
  const themeAttrs = useThemeAttrs(calendarAnatomy);
  const mergedRef = useMergedRef<HTMLElement>(ref, undefined, undefined);
  if (view !== 'day') return null;
  const props = mergeProps({ ...themeAttrs.gridHead, ...toCalendarReactProps(parts.gridHead), ref: mergedRef }, rest);
  return (
    <thead {...props}>
      <tr {...themeAttrs.gridRow} {...toCalendarReactProps(parts.gridRow)}>
        {parts.layout.weekdays.map((weekday) => (
          <CalendarWeekdayContext key={weekday.label} value={weekday}>
            {typeof children === 'function' ? children(weekday) : (children ?? <CalendarHeadCell />)}
          </CalendarWeekdayContext>
        ))}
      </tr>
    </thead>
  );
}

/**
 * The weekday names above the days of the day view. It renders a `<thead>` with one row and draws its children once
 * for each weekday. It draws nothing in the month and year views.
 *
 * Give markup, or a function of the weekday. When it has no children, it draws a head cell with the weekday text.
 * Native `thead` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Calendar.GridHead>{(weekday) => <Calendar.HeadCell>{weekday.text}</Calendar.HeadCell>}</Calendar.GridHead>
 * @cckPart gridHead
 * @param props - The GridHead props.
 * @returns The rendered element, or nothing outside the day view.
 */
export const CalendarGridHead: CalendarPart<CalendarGridHeadProps> = Object.assign(CalendarGridHeadImpl, {
  displayName: 'Calendar.GridHead',
});
