'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useCalendarContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarPagerProps, CalendarRenderProps, CalendarState } from './calendar.types';
import { useCalendarPartProps } from './use-calendar-part-props';

/** The attributes that state the button; an author value can never replace them. */
const RESERVED = ['type', 'disabled', 'aria-disabled', 'data-disabled'];

/**
 * Renders the previous or the next button: a `<button>` with the name of the view, the icon of the theme when it has
 * no content, and the page event on click.
 *
 * @param part - The part to render.
 * @param name - The part name for the error message.
 * @param props - The part props.
 * @returns The rendered element.
 */
export function useCalendarPager(
  part: 'prevTrigger' | 'nextTrigger',
  name: string,
  props: CalendarPagerProps,
): ReactElement {
  const { render, ref, children, ...rest } = props;
  const { parts, view, disabled, readOnly } = useCalendarContext(name);
  const themeAttrs = useThemeAttrs(calendarAnatomy)[part];
  const iconName = usePartIcon(calendarAnatomy, part, children);
  const merged = useCalendarPartProps({
    ours: { ...themeAttrs, ...toCalendarReactProps(parts[part]) },
    rest: { ...rest, children: iconName === undefined ? children : <SvgIcon iconName={iconName} /> },
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<CalendarRenderProps, CalendarState>(render, 'button', merged, { view, disabled, readOnly });
}
