'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import { useMergedRef } from '../internal/use-merged-ref';
import { CalendarCell } from './calendar-cell';
import { CalendarCellContext, useCalendarContext, useCalendarGridContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarGridBodyProps, CalendarPart } from './calendar.types';

function CalendarGridBodyImpl({ ref, children, ...rest }: CalendarGridBodyProps): ReactElement {
  const { parts } = useCalendarContext('Calendar.GridBody');
  const grid = useCalendarGridContext('Calendar.GridBody');
  const themeAttrs = useThemeAttrs(calendarAnatomy);
  const mergedRef = useMergedRef<HTMLElement>(ref, undefined, undefined);
  const props = mergeProps({ ...themeAttrs.gridBody, ...toCalendarReactProps(parts.gridBody), ref: mergedRef }, rest);
  return (
    <tbody {...props}>
      {grid.weeks.map((week) => (
        <tr key={week[0]?.date.getTime()} {...themeAttrs.gridRow} {...toCalendarReactProps(parts.gridRow)}>
          {week.map((cell) => (
            <CalendarCellContext key={cell.date.getTime()} value={cell}>
              {typeof children === 'function' ? children(cell) : (children ?? <CalendarCell />)}
            </CalendarCellContext>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

/**
 * The rows of days, months or years of one grid. It renders a `<tbody>` with a row for each week, or for each four
 * months or years, and draws its children once for each cell.
 *
 * Give markup, or a function of the cell state. When it has no children, it draws a cell that holds its button.
 * Native `tbody` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Calendar.GridBody>
 *   {(cell) => (
 *     <Calendar.Cell>
 *       <Calendar.CellTrigger>{cell.text}</Calendar.CellTrigger>
 *     </Calendar.Cell>
 *   )}
 * </Calendar.GridBody>
 * @cckPart gridBody
 * @param props - The GridBody props.
 * @returns The rendered element.
 */
export const CalendarGridBody: CalendarPart<CalendarGridBodyProps> = Object.assign(CalendarGridBodyImpl, {
  displayName: 'Calendar.GridBody',
});
