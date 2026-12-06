'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { renderElement } from '../internal/render-element';
import { useCalendarContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarHeadingProps, CalendarPart, CalendarRenderProps, CalendarState } from './calendar.types';
import { useCalendarPartProps } from './use-calendar-part-props';

/** The attributes that state the heading; an author value can never replace them. */
const RESERVED = ['id'];

function CalendarHeadingImpl({ render, ref, children, ...rest }: CalendarHeadingProps): ReactElement {
  const { parts, view, disabled, readOnly } = useCalendarContext('Calendar.Heading');
  const themeAttrs = useThemeAttrs(calendarAnatomy).heading;
  const props = useCalendarPartProps({
    ours: { ...themeAttrs, ...toCalendarReactProps(parts.heading) },
    rest: { ...rest, children: hasContent(children) ? children : parts.layout.heading },
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<CalendarRenderProps, CalendarState>(render, 'span', props, { view, disabled, readOnly });
}

/**
 * The visible text of what the calendar shows, such as "December 2026". It renders a `<span>`. Its id names the grid
 * when one month is shown. It is not a live region: the calendar renders a hidden live text of its own.
 *
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Calendar.Heading />
 * @cckPart heading
 * @param props - The Heading props.
 * @returns The rendered element.
 */
export const CalendarHeading: CalendarPart<CalendarHeadingProps> = Object.assign(CalendarHeadingImpl, {
  displayName: 'Calendar.Heading',
});
