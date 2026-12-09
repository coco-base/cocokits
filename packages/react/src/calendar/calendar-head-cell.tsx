'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { useMergedRef } from '../internal/use-merged-ref';
import { useCalendarContext, useCalendarWeekdayContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarHeadCellProps, CalendarPart } from './calendar.types';

/** The attributes that state the head cell; an author value can never replace them. */
const RESERVED = ['scope', 'abbr', 'data-weekend'];

function CalendarHeadCellImpl({ ref, children, ...rest }: CalendarHeadCellProps): ReactElement {
  const { parts } = useCalendarContext('Calendar.HeadCell');
  const weekday = useCalendarWeekdayContext('Calendar.HeadCell');
  const themeAttrs = useThemeAttrs(calendarAnatomy).headCell;
  const mergedRef = useMergedRef<HTMLElement>(ref, undefined, undefined);
  const props = mergeProps(
    { ...themeAttrs, ...toCalendarReactProps(parts.headCell(weekday)), ref: mergedRef },
    { ...withoutReserved(rest, RESERVED), children: hasContent(children) ? children : weekday.text },
  );
  return <th {...props} />;
}

/**
 * The name of one weekday above its column. It renders a `<th scope="col">` whose `abbr` is the long weekday name.
 * Weekend days of the locale get `data-weekend`.
 *
 * Place it inside `Calendar.GridHead`, which draws it once for each weekday. When it has no children, it shows the
 * weekday text by `weekdayFormat`. Native `th` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Calendar.HeadCell />
 * @cckPart headCell
 * @param props - The HeadCell props.
 * @returns The rendered element.
 */
export const CalendarHeadCell: CalendarPart<CalendarHeadCellProps> = Object.assign(CalendarHeadCellImpl, {
  displayName: 'Calendar.HeadCell',
});
