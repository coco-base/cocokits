'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { useMergedRef } from '../internal/use-merged-ref';
import { CalendarCellTrigger } from './calendar-cell-trigger';
import { useCalendarCellContext, useCalendarContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarCellProps, CalendarPart } from './calendar.types';

/** The attributes that state the cell; an author value can never replace them. */
const RESERVED = ['role', 'aria-selected'];

function CalendarCellImpl({ ref, children, ...rest }: CalendarCellProps): ReactElement {
  const { parts } = useCalendarContext('Calendar.Cell');
  const cell = useCalendarCellContext('Calendar.Cell');
  const themeAttrs = useThemeAttrs(calendarAnatomy);
  const mergedRef = useMergedRef<HTMLElement>(ref, undefined, undefined);
  const description = parts.cellDescription(cell);
  const props = mergeProps(
    { ...themeAttrs.cell, ...toCalendarReactProps(parts.cell(cell)), ref: mergedRef },
    {
      ...withoutReserved(rest, RESERVED),
      children: (
        <>
          {hasContent(children) ? children : <CalendarCellTrigger />}
          {description === undefined ? null : (
            <span {...themeAttrs.cellDescription} {...toCalendarReactProps(description)}>
              {description.text}
            </span>
          )}
        </>
      ),
    },
  );
  return <td {...props} />;
}

/**
 * The cell of one day, month or year. It renders a `<td role="gridcell">` with `aria-selected`. It is `"true"` on the
 * selected day and on every day of the shown range, and `"false"` on every other, also when the calendar is disabled.
 *
 * Place it inside `Calendar.GridBody`, which draws it once for each cell. When it has no children, it holds the cell
 * button. A cell with a description also holds the hidden description that the button points at. Native `td` props
 * pass through, and `ref` reaches the element.
 *
 * @example
 * <Calendar.Cell>
 *   <Calendar.CellTrigger />
 * </Calendar.Cell>
 * @cckPart cell
 * @cckPart cellDescription
 * @param props - The Cell props.
 * @returns The rendered element.
 */
export const CalendarCell: CalendarPart<CalendarCellProps> = Object.assign(CalendarCellImpl, {
  displayName: 'Calendar.Cell',
});
