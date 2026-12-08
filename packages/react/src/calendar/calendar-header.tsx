'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { useCalendarContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarHeaderProps, CalendarPart, CalendarRenderProps, CalendarState } from './calendar.types';
import { useCalendarPartProps } from './use-calendar-part-props';

function CalendarHeaderImpl({ render, ref, ...rest }: CalendarHeaderProps): ReactElement {
  const { parts, view, disabled, readOnly } = useCalendarContext('Calendar.Header');
  const themeAttrs = useThemeAttrs(calendarAnatomy).header;
  const props = useCalendarPartProps({
    ours: { ...themeAttrs, ...toCalendarReactProps(parts.header) },
    rest,
    ref,
    render,
  });
  return renderElement<CalendarRenderProps, CalendarState>(render, 'div', props, { view, disabled, readOnly });
}

/**
 * The row above the grids that holds the previous, view and next buttons. It renders a `<div>`.
 *
 * Put the buttons inside, in any order, beside your own content. Native `div` props pass through, and `ref` reaches
 * the element.
 *
 * @example
 * <Calendar.Header>
 *   <Calendar.PrevTrigger />
 *   <Calendar.ViewTrigger />
 *   <Calendar.NextTrigger />
 * </Calendar.Header>
 * @cckPart header
 * @param props - The Header props.
 * @returns The rendered element.
 */
export const CalendarHeader: CalendarPart<CalendarHeaderProps> = Object.assign(CalendarHeaderImpl, {
  displayName: 'Calendar.Header',
});
