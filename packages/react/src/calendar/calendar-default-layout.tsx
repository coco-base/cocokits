'use client';

import type { ReactElement } from 'react';
import { CalendarGrid } from './calendar-grid';
import { CalendarHeader } from './calendar-header';
import { CalendarNextTrigger } from './calendar-next-trigger';
import { CalendarPrevTrigger } from './calendar-prev-trigger';
import { CalendarViewTrigger } from './calendar-view-trigger';

/**
 * What a root draws when it has no children: the header with its three buttons, then the grids. Writing these parts
 * out gives the same markup.
 *
 * @internal
 */
export function CalendarDefaultLayout(): ReactElement {
  return (
    <>
      <CalendarHeader>
        <CalendarPrevTrigger />
        <CalendarViewTrigger />
        <CalendarNextTrigger />
      </CalendarHeader>
      <CalendarGrid />
    </>
  );
}
