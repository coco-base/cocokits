'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { hasContent } from '../internal/has-content';
import { renderElement } from '../internal/render-element';
import { CalendarHeading } from './calendar-heading';
import { useCalendarContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import { CalendarViewTriggerIcon } from './calendar-view-trigger-icon';
import type { CalendarPart, CalendarRenderProps, CalendarState, CalendarViewTriggerProps } from './calendar.types';
import { useCalendarPartProps } from './use-calendar-part-props';

/** The attributes that state the button; an author value can never replace them. */
const RESERVED = ['type', 'disabled', 'data-disabled'];

function CalendarViewTriggerImpl({ render, ref, children, ...rest }: CalendarViewTriggerProps): ReactElement {
  const { parts, view, disabled, readOnly } = useCalendarContext('Calendar.ViewTrigger');
  const themeAttrs = useThemeAttrs(calendarAnatomy).viewTrigger;
  const props = useCalendarPartProps({
    ours: { ...themeAttrs, ...toCalendarReactProps(parts.viewTrigger) },
    rest: {
      ...rest,
      children: hasContent(children) ? (
        children
      ) : (
        <>
          <CalendarHeading />
          <CalendarViewTriggerIcon />
        </>
      ),
    },
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<CalendarRenderProps, CalendarState>(render, 'button', props, { view, disabled, readOnly });
}

/**
 * The button that changes the view. It renders a `<button type="button">`. In the day view it opens the year view;
 * in the month and year views it returns to the day view.
 *
 * Its name is the label function of the period, so the visible text is part of the name. In December 2026 it is
 * `December 2026, choose month and year`, unless you set your own `aria-label`. When it has no content, it holds the
 * heading and its icon.
 *
 * To render another element, use `render` with a `<button>`. Native button props pass through, and `ref` reaches the
 * element.
 *
 * @example
 * <Calendar.ViewTrigger>
 *   <Calendar.Heading />
 *   <Calendar.ViewTriggerIcon />
 * </Calendar.ViewTrigger>
 * @cckPart viewTrigger
 * @param props - The ViewTrigger props.
 * @returns The rendered element.
 */
export const CalendarViewTrigger: CalendarPart<CalendarViewTriggerProps> = Object.assign(CalendarViewTriggerImpl, {
  displayName: 'Calendar.ViewTrigger',
});
