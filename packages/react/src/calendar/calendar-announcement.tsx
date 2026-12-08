'use client';

import type { ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { visuallyHiddenStyle } from '@cocokits/utils';
import { toCalendarReactProps } from './calendar-react-props';
import { useCalendarContext } from './calendar-context';

/**
 * The live text of the calendar: a hidden polite live region that repeats the heading, outside every button. The
 * Root renders it; the author never writes it.
 *
 * @internal
 */
export function CalendarAnnouncement(): ReactElement {
  const { parts } = useCalendarContext('Calendar.Root');
  const themeAttrs = useThemeAttrs(calendarAnatomy).announcement;
  return (
    <span {...themeAttrs} {...toCalendarReactProps(parts.announcement)} style={visuallyHiddenStyle}>
      {parts.announcement.text}
    </span>
  );
}
