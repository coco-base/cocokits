'use client';

import type { ReactElement } from 'react';
import type { CalendarPagerProps, CalendarPart } from './calendar.types';
import { useCalendarPager } from './use-calendar-pager';

function CalendarNextTriggerImpl(props: CalendarPagerProps): ReactElement {
  return useCalendarPager('nextTrigger', 'Calendar.NextTrigger', props);
}

/**
 * The button that shows the next month, year or page of years. It renders a `<button type="button">` that holds an
 * icon.
 *
 * Its name depends on the view and comes from `labels`, unless you set your own `aria-label`. When the next page is
 * after `max`, it gets `aria-disabled="true"` and keeps its focus. Content you give it replaces the icon. To render
 * another element, use `render` with a `<button>`. Native button props pass through, and `ref` reaches the element.
 *
 * @example
 * <Calendar.NextTrigger />
 * @cckPart nextTrigger
 * @param props - The NextTrigger props.
 * @returns The rendered element.
 */
export const CalendarNextTrigger: CalendarPart<CalendarPagerProps> = Object.assign(CalendarNextTriggerImpl, {
  displayName: 'Calendar.NextTrigger',
});
