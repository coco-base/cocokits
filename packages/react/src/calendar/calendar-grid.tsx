'use client';

import { createElement, type ReactElement } from 'react';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutEmptyName, withoutReserved } from '../internal/merge-props';
import { useMergedRef } from '../internal/use-merged-ref';
import { hasContent } from '../internal/has-content';
import { CalendarGridBody } from './calendar-grid-body';
import { CalendarGridHead } from './calendar-grid-head';
import { CalendarGridContext, useCalendarContext } from './calendar-context';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarGridProps, CalendarPart } from './calendar.types';

/** The attributes that state the grid; an author value can never replace them. */
const RESERVED = ['id', 'role', 'aria-multiselectable', 'aria-readonly', 'aria-disabled', 'data-view'];

function CalendarGridImpl({ ref, children, ...rest }: CalendarGridProps): ReactElement {
  const { parts } = useCalendarContext('Calendar.Grid');
  const themeAttrs = useThemeAttrs(calendarAnatomy).grid;
  const mergedRef = useMergedRef<HTMLElement>(ref, undefined, undefined);
  const own = withoutEmptyName(withoutReserved(rest, RESERVED));
  // The author's own name wins, so the heading does not name the grid as well.
  const computedName = own['aria-label'] === undefined ? [] : ['aria-labelledby'];
  const content = hasContent(children) ? (
    children
  ) : (
    <>
      <CalendarGridHead />
      <CalendarGridBody />
    </>
  );
  return (
    <>
      {parts.layout.grids.map((grid) => (
        <CalendarGridContext key={grid.id} value={grid}>
          {createElement(
            'table',
            mergeProps(
              {
                ...themeAttrs,
                ...withoutReserved(toCalendarReactProps(parts.grid(grid)), computedName),
                ref: mergedRef,
              },
              { ...own, children: content },
            ),
          )}
        </CalendarGridContext>
      ))}
    </>
  );
}

/**
 * One grid for each visible month in the day view, and one in the month and year views. It renders a
 * `<table role="grid">` and draws its children once for each grid.
 *
 * With one grid, the heading names it. With several, each grid is named by its month. Your own `aria-label` or
 * `aria-labelledby` wins. With several months the same name goes on every grid; leave it out so each grid is named by
 * its month.
 *
 * A Range calendar sets `aria-multiselectable="true"`. When it has no children, the grid draws a head and a body.
 * Native `table` props pass through, and `ref` reaches each element.
 *
 * @example
 * <Calendar.Grid>
 *   <Calendar.GridHead />
 *   <Calendar.GridBody />
 * </Calendar.Grid>
 * @cckPart grid
 * @param props - The Grid props.
 * @returns The rendered elements.
 */
export const CalendarGrid: CalendarPart<CalendarGridProps> = Object.assign(CalendarGridImpl, {
  displayName: 'Calendar.Grid',
});
