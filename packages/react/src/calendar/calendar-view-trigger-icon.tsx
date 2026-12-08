'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useCalendarContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarPart, CalendarRenderProps, CalendarState, CalendarViewTriggerIconProps } from './calendar.types';
import { useCalendarPartProps } from './use-calendar-part-props';

/** The attributes that state the icon; an author value can never replace them. */
const RESERVED = ['aria-hidden'];

function CalendarViewTriggerIconImpl({ render, ref, children, ...rest }: CalendarViewTriggerIconProps): ReactElement {
  const { parts, view, disabled, readOnly } = useCalendarContext('Calendar.ViewTriggerIcon');
  const themeAttrs = useThemeAttrs(calendarAnatomy).viewTriggerIcon;
  const iconName = usePartIcon(calendarAnatomy, 'viewTriggerIcon', children);
  const props = useCalendarPartProps({
    ours: { ...themeAttrs, ...toCalendarReactProps(parts.viewTriggerIcon) },
    rest: { ...rest, children: iconName === undefined ? children : <SvgIcon iconName={iconName} /> },
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<CalendarRenderProps, CalendarState>(render, 'span', props, { view, disabled, readOnly });
}

/**
 * The icon of the view button. It renders a `<span aria-hidden="true">` that holds an icon drawn with `SvgIcon`: your
 * content, else the icon the theme names in `components.calendar.icons`.
 *
 * Content you give it replaces the icon. A theme icon must be registered, for example with `IconProvider`.
 *
 * @example
 * <Calendar.ViewTriggerIcon />
 * @cckPart viewTriggerIcon
 * @param props - The ViewTriggerIcon props.
 * @returns The rendered element.
 */
export const CalendarViewTriggerIcon: CalendarPart<CalendarViewTriggerIconProps> = Object.assign(
  CalendarViewTriggerIconImpl,
  { displayName: 'Calendar.ViewTriggerIcon' },
);
