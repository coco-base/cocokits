import { dataAttr, visuallyHiddenStyleText } from '@cocokits/utils';
import { calendarAnatomy } from './calendar.anatomy';
import { dayKey, displayDay, isoOf } from './calendar-dates';
import { findCalendarKeyBinding } from './calendar-keymap';
import { buildLayout, resolveLabels } from './calendar-layout';
import type {
  CalendarCellDescriptionProps,
  CalendarCellProps,
  CalendarCellTriggerProps,
  CalendarGridProps,
  CalendarHeadCellProps,
  CalendarPagerProps,
  CalendarParts,
} from './calendar-props.types';
import type {
  CalendarCellState,
  CalendarEvent,
  CalendarGridState,
  CalendarLabels,
  CalendarLayout,
  CalendarState,
  CalendarView,
  CalendarWeekdayState,
} from './calendar.types';

function pagerLabel(labels: CalendarLabels, view: CalendarView, direction: 'previous' | 'next'): string {
  if (view === 'day') return direction === 'previous' ? labels.previousMonth : labels.nextMonth;
  if (view === 'month') return direction === 'previous' ? labels.previousYear : labels.nextYear;
  return direction === 'previous' ? labels.previousYears : labels.nextYears;
}

function descriptionText(cell: CalendarCellState, labels: CalendarLabels): string | undefined {
  const parts = [
    cell.description,
    cell.rangeStart ? labels.startDate : undefined,
    cell.rangeEnd ? labels.endDate : undefined,
  ];
  const text = parts.filter((part): part is string => part !== undefined && part !== '').join(', ');
  return text === '' ? undefined : text;
}

/**
 * Computes the props of every Calendar part. Pure: no DOM, no clock, the same result on the server and on the
 * first client render. The handlers send events; they compute nothing while the props are computed.
 *
 * @param state - The author's props and the tracked facts (focused date, visible month, anchor, today).
 * @param send - Receives the events; pass them to `transitionCalendar` and apply the result.
 * @returns What is drawn, the props of the fixed parts and a function per grid, head cell and cell.
 */
export function getCalendarProps(state: CalendarState, send: (event: CalendarEvent) => void): CalendarParts {
  const { classes } = calendarAnatomy;
  const layout: CalendarLayout = buildLayout(state);
  const labels = resolveLabels(state);
  const view = layout.view;
  const disabled = state.disabled === true;
  const focus = displayDay(state.focusedDate, state.locale);
  const descriptionId = (cell: CalendarCellState): string => `${state.id}-description-${isoOf(cell.date)}`;
  const pager = (direction: 'previous' | 'next', blocked: boolean): CalendarPagerProps => ({
    class: direction === 'previous' ? classes.prevTrigger : classes.nextTrigger,
    type: 'button',
    'aria-label': pagerLabel(labels, view, direction),
    'aria-disabled': blocked && !disabled ? 'true' : undefined,
    disabled: disabled ? true : undefined,
    'data-disabled': dataAttr(blocked || disabled),
    onClick: (event) => {
      if (event.defaultPrevented) return;
      send({ type: direction === 'previous' ? 'PREV.CLICK' : 'NEXT.CLICK', event });
    },
  });
  const minView = state.minView ?? 'day';
  const inert = minView === 'year';
  const viewTriggerLabel = (): string => {
    if (inert) return layout.heading;
    return view === 'day' || (view === 'month' && minView === 'month')
      ? labels.chooseMonthAndYear(layout.heading)
      : labels.chooseDate(layout.heading);
  };
  const isTabStop = (cell: CalendarCellState): boolean => {
    if (disabled) return false;
    if (cell.view === 'day') return !cell.outsideMonth && dayKey(cell.date) === dayKey(state.focusedDate);
    const day = displayDay(cell.date, state.locale);
    return day.year === focus.year && (cell.view === 'year' || day.month === focus.month);
  };
  return {
    layout,
    root: {
      class: classes.root,
      role: 'group',
      'data-view': view,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(state.readonly),
      'data-range': dataAttr(state.selection === 'range'),
      onKeyDown: (event) => {
        if (event.defaultPrevented || event.isComposing || state.anchor == null) return;
        if (findCalendarKeyBinding(view, event.key, event.shiftKey, 'root') === undefined) return;
        event.preventDefault();
        send({ type: 'ROOT.ESCAPE', event });
      },
    },
    header: { class: classes.header },
    prevTrigger: pager('previous', layout.prevDisabled),
    nextTrigger: pager('next', layout.nextDisabled),
    viewTrigger: {
      class: classes.viewTrigger,
      type: 'button',
      'aria-label': viewTriggerLabel(),
      'aria-disabled': inert && !disabled ? 'true' : undefined,
      disabled: disabled ? true : undefined,
      'data-disabled': dataAttr(disabled || inert),
      onClick: (event) => {
        if (event.defaultPrevented) return;
        send({ type: 'VIEW.CLICK', event });
      },
    },
    viewTriggerIcon: { class: classes.viewTriggerIcon, 'aria-hidden': 'true' },
    heading: { class: classes.heading, id: layout.headingId },
    announcement: {
      class: classes.announcement,
      'aria-live': 'polite',
      'aria-atomic': 'true',
      style: visuallyHiddenStyleText,
      text: layout.heading,
    },
    grid(grid: CalendarGridState): CalendarGridProps {
      const several = view === 'day' && layout.grids.length > 1;
      return {
        class: classes.grid,
        id: grid.id,
        role: 'grid',
        'aria-labelledby': several ? undefined : layout.headingId,
        'aria-label': several ? grid.label : undefined,
        'aria-multiselectable': state.selection === 'range' ? 'true' : undefined,
        'aria-readonly': state.readonly === true ? 'true' : undefined,
        'aria-disabled': disabled ? 'true' : undefined,
        'data-view': view,
      };
    },
    gridHead: { class: classes.gridHead },
    gridBody: { class: classes.gridBody },
    gridRow: { class: classes.gridRow },
    headCell: (weekday: CalendarWeekdayState): CalendarHeadCellProps => ({
      class: classes.headCell,
      scope: 'col',
      abbr: weekday.label,
      'data-weekend': dataAttr(weekday.weekend),
    }),
    cell: (cell: CalendarCellState): CalendarCellProps => ({
      class: classes.cell,
      role: 'gridcell',
      'aria-selected': cell.selected ? 'true' : 'false',
    }),
    cellTrigger(cell: CalendarCellState): CalendarCellTriggerProps {
      const described = descriptionText(cell, labels) !== undefined;
      return {
        class: classes.cellTrigger,
        type: 'button',
        tabIndex: isTabStop(cell) ? 0 : -1,
        'aria-label': cell.label,
        'aria-current': cell.today ? 'date' : undefined,
        'aria-disabled': cell.disabled || cell.unavailable ? 'true' : undefined,
        'aria-describedby': described ? descriptionId(cell) : undefined,
        'data-value': isoOf(cell.date),
        'data-selected': dataAttr(cell.selected),
        'data-range-start': dataAttr(cell.rangeStart),
        'data-range-end': dataAttr(cell.rangeEnd),
        'data-today': dataAttr(cell.today),
        'data-weekend': dataAttr(cell.weekend),
        'data-outside-month': dataAttr(cell.outsideMonth),
        'data-unavailable': dataAttr(cell.unavailable),
        'data-disabled': dataAttr(cell.disabled),
        onClick: (event) => {
          if (event.defaultPrevented) return;
          send({ type: 'CELL.CLICK', date: cell.date, event });
        },
        onKeyDown: (event) => {
          if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
          if (findCalendarKeyBinding(view, event.key, event.shiftKey, 'cellTrigger') === undefined) return;
          event.preventDefault();
          send({ type: 'CELL.KEY', key: event.key, shiftKey: event.shiftKey, event });
        },
        onPointerEnter: () => {
          send({ type: 'CELL.PREVIEW', date: cell.date });
        },
        onFocus: () => {
          send({ type: 'CELL.PREVIEW', date: cell.date });
        },
      };
    },
    cellDescription(cell: CalendarCellState): CalendarCellDescriptionProps | undefined {
      const text = descriptionText(cell, labels);
      return text === undefined
        ? undefined
        : { class: classes.cellDescription, id: descriptionId(cell), hidden: true, text };
    },
  };
}
