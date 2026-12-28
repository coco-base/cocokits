'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useItemThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { renderElement } from '../internal/render-element';
import { useCalendarCellContext, useCalendarContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarCellState, CalendarCellTriggerProps, CalendarPart, CalendarRenderProps } from './calendar.types';
import { useCalendarPartProps } from './use-calendar-part-props';

/** The attributes that state the day; an author value can never replace them. */
const RESERVED = [
  'type',
  'tabIndex',
  'aria-current',
  'aria-disabled',
  'aria-describedby',
  'data-value',
  'data-selected',
  'data-range-start',
  'data-range-end',
  'data-today',
  'data-weekend',
  'data-outside-month',
  'data-unavailable',
  'data-disabled',
];

function CalendarCellTriggerImpl({ render, ref, children, ...rest }: CalendarCellTriggerProps): ReactElement {
  const { parts } = useCalendarContext('Calendar.CellTrigger');
  const cell = useCalendarCellContext('Calendar.CellTrigger');
  const itemThemeAttrs = useItemThemeAttrs(calendarAnatomy);
  const content = typeof children === 'function' ? children(cell) : hasContent(children) ? children : cell.text;
  const props = useCalendarPartProps({
    ours: {
      ...itemThemeAttrs('cellTrigger', { dayTone: cell.tone }),
      ...toCalendarReactProps(parts.cellTrigger(cell)),
    },
    rest: { ...rest, children: content },
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<CalendarRenderProps, CalendarCellState>(render, 'button', props, cell);
}

/**
 * The button of one day, month or year. It renders a `<button type="button">` with the full date as its name,
 * unless you set your own `aria-label`. It is the click target and the single tab stop of the calendar.
 *
 * A day that cannot be picked gets `aria-disabled="true"`, never the native `disabled`, so the user can still focus
 * and read it. The facts of the day are `data-*` attributes. Give markup, or a function of the cell state; without
 * children it shows the day number. To render another element, use `render` with a `<button>`. Native button props
 * pass through, and `ref` reaches the element.
 *
 * @example
 * <Calendar.CellTrigger>{(cell) => <span>{cell.text}</span>}</Calendar.CellTrigger>
 * @cckPart cellTrigger
 * @param props - The CellTrigger props.
 * @returns The rendered element.
 */
export const CalendarCellTrigger: CalendarPart<CalendarCellTriggerProps> = Object.assign(CalendarCellTriggerImpl, {
  displayName: 'Calendar.CellTrigger',
});
