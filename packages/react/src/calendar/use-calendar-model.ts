'use client';

import { useCallback, useContext, useId, useMemo, useState, type HTMLAttributes } from 'react';
import { coerceDate, isSameDateValue, type DateRange } from '@cocokits/cdk/date';
import {
  getCalendarProps,
  getInitialFocusedDate,
  isPickedAgain,
  transitionCalendar,
  type CalendarEvent,
  type CalendarParts,
  type CalendarSelection,
  type CalendarState as MachineState,
  type CalendarView,
} from '@cocokits/machines/calendar';
import { useLocale } from '@cocokits/react-core';
import { OwnedStateContext } from '../internal/owned-state';
import { useControllableState } from '../internal/use-controllable-state';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useCalendarConfig } from '../internal/calendar-config';
import { usePickedAgain } from '../internal/calendar-host';
import type { CalendarDateInput, RangeCalendarRootProps } from './calendar-root.types';
import type { CalendarChangeDetails } from './calendar.types';

/** The props both roots read; the value types differ, so the model works on `Date | DateRange`. */
export interface CalendarModelProps extends Omit<
  RangeCalendarRootProps,
  'value' | 'defaultValue' | 'onValueChange' | 'children' | 'render'
> {
  /** Only the Calendar reads it; the Range calendar keeps the day view. */
  readonly minView?: CalendarView | undefined;
  readonly value?: Date | DateRange | null | undefined;
  readonly defaultValue?: CalendarDateInput | DateRange<CalendarDateInput> | null | undefined;
  readonly onValueChange?: ((value: never, details: CalendarChangeDetails) => void) | undefined;
}

/** What the roots draw from. */
export interface CalendarModel {
  /** The props of the root element: the props the model does not read. */
  readonly element: Omit<HTMLAttributes<HTMLElement>, 'color' | 'defaultValue' | 'children'>;
  /** Whether the calendar is disabled. */
  readonly disabled: boolean;
  /** Whether the calendar is read-only. */
  readonly readOnly: boolean;
  /** The props of every part. */
  readonly parts: CalendarParts;
  /** The shown view: never smaller than `minView`. */
  readonly view: CalendarView;
  /** A key that changes when the focused date, the view or the visible month changes. */
  readonly focusKey: string;
}

const isDateRange = (value: unknown): value is DateRange<CalendarDateInput> =>
  typeof value === 'object' && value !== null && !(value instanceof Date) && 'start' in value;

/** The value as native dates: a day, a range, or `null` for anything that is not a valid date. */
function coerceValue(
  selection: CalendarSelection,
  raw: CalendarDateInput | DateRange<CalendarDateInput> | null | undefined,
): Date | DateRange | null {
  if (isDateRange(raw)) {
    const start = coerceDate(raw.start);
    const end = coerceDate(raw.end);
    return selection === 'range' && start !== null && end !== null ? { start, end } : null;
  }
  return selection === 'single' ? coerceDate(raw) : null;
}

/** The time number of a date, or `null`: the key a stable `Date` object hangs on. */
const timeOf = (date: Date | null): number | null => (date === null ? null : date.getTime());

/** A `Date` object that changes only when the time number changes, so a new object of the same instant is no change. */
const dateAt = (time: number | null): Date | null => (time === null ? null : new Date(time));

type ValueHandler = (value: Date | DateRange, details: CalendarChangeDetails) => void;

/**
 * The state of a calendar: the value, the focused date and the view as controlled or uncontrolled state, the visible
 * month, the range anchor and preview, and the machine props of every part. A change the user makes goes through
 * `dispatch`; a change the parent makes is never reported.
 */
export function useCalendarModel(selection: CalendarSelection, props: CalendarModelProps): CalendarModel {
  const {
    value: valueProp,
    defaultValue,
    onValueChange,
    focusedValue,
    defaultFocusedValue,
    onFocusedValueChange,
    view: viewProp,
    defaultView = 'day',
    onViewChange,
    minView: minViewProp,
    min: minProp,
    max: maxProp,
    isDateUnavailable,
    dayConfig,
    labels,
    firstDayOfWeek,
    weekdayFormat,
    fixedWeeks,
    locale: localeProp,
    numberOfMonths,
    pagedNavigation,
    allowNonContiguousRanges,
    disabled = false,
    readOnly = false,
    ...element
  } = props;
  const minView = selection === 'single' ? minViewProp : undefined;
  const id = useId();
  const locale = useLocale(localeProp);
  const config = useCalendarConfig({ firstDayOfWeek, weekdayFormat, fixedWeeks, labels, dayConfig });
  const minTime = timeOf(coerceDate(minProp));
  const maxTime = timeOf(coerceDate(maxProp));
  const min = useMemo(() => dateAt(minTime), [minTime]);
  const max = useMemo(() => dateAt(maxTime), [maxTime]);

  // Read once: the clock is read here, but the machine gets `today` only after mount, so the server marks no day.
  const [created] = useState(() => new Date());
  const [today, setToday] = useState<Date | undefined>(undefined);
  useIsomorphicLayoutEffect(() => {
    setToday(created);
  }, [created]);

  const [value, setValue] = useControllableState<Date | DateRange | null, CalendarChangeDetails>({
    value: valueProp,
    defaultValue: coerceValue(selection, defaultValue),
    onChange: (next, details) => {
      if (next !== null) (onValueChange as ValueHandler | undefined)?.(next, details);
    },
    name: '<Calendar.Root value>',
    isSameValue: isSameDateValue,
    owned: useContext(OwnedStateContext),
  });
  // Unset until the user moves the focused date.
  const [rawFocus, setFocusedDate] = useControllableState<Date | undefined, CalendarChangeDetails>({
    value: focusedValue,
    defaultValue: undefined,
    onChange: (next, details) => {
      if (next !== undefined) onFocusedValueChange?.(next, details);
    },
    name: '<Calendar.Root focusedValue>',
    isSameValue: isSameDateValue,
  });
  const [view, setView] = useControllableState<CalendarView, CalendarChangeDetails>({
    value: viewProp,
    defaultValue: defaultView,
    onChange: onViewChange,
    name: '<Calendar.Root view>',
  });
  const [visibleStart, setVisibleStart] = useState<Date | undefined>(undefined);
  const [anchor, setAnchor] = useState<Date | null>(null);
  const [preview, setPreview] = useState<Date | null>(null);

  // Derived in every render, so an unmoved calendar follows the value and nothing is reported.
  const focusedTime = getInitialFocusedDate({
    value: rawFocus === undefined ? value : undefined,
    startAt: rawFocus ?? coerceDate(defaultFocusedValue),
    today: created,
    min,
    max,
  }).getTime();
  const focusedDate = useMemo(() => new Date(focusedTime), [focusedTime]);

  const machineState = useMemo<MachineState>(
    () => ({
      id,
      selection,
      locale,
      value,
      focusedDate,
      visibleStart,
      view,
      minView,
      min,
      max,
      isDateUnavailable,
      numberOfMonths,
      pagedNavigation,
      allowNonContiguousRanges,
      disabled,
      readonly: readOnly,
      today,
      anchor,
      preview,
      firstDayOfWeek: config.firstDayOfWeek,
      weekdayFormat: config.weekdayFormat,
      fixedWeeks: config.fixedWeeks,
      labels: config.labels,
      dayConfig: config.dayConfig,
    }),
    [
      id,
      selection,
      locale,
      value,
      focusedDate,
      visibleStart,
      view,
      minView,
      min,
      max,
      isDateUnavailable,
      numberOfMonths,
      pagedNavigation,
      allowNonContiguousRanges,
      disabled,
      readOnly,
      today,
      anchor,
      preview,
      config.firstDayOfWeek,
      config.weekdayFormat,
      config.fixedWeeks,
      config.labels,
      config.dayConfig,
    ],
  );

  const onPickedAgain = usePickedAgain();
  const dispatch = useCallback(
    (event: CalendarEvent): void => {
      const result = transitionCalendar(machineState, event);
      const details = (): CalendarChangeDetails => ({ reason: 'select', event: 'event' in event ? event.event : null });
      if (result.anchor !== undefined) setAnchor(result.anchor);
      if (result.preview !== undefined) setPreview(result.preview);
      if (result.visibleStart !== undefined) setVisibleStart(result.visibleStart);
      if (result.focusedDate !== undefined && result.focusedDate.getTime() !== machineState.focusedDate.getTime()) {
        setFocusedDate(result.focusedDate, details());
      }
      if (result.view !== undefined) setView(result.view, details());
      if (result.value !== undefined) setValue(result.value, details());
      if (event.type === 'CELL.CLICK' && isPickedAgain(machineState, event)) onPickedAgain?.(event.event);
    },
    [machineState, setFocusedDate, setView, setValue, onPickedAgain],
  );

  const parts = useMemo(() => getCalendarProps(machineState, dispatch), [machineState, dispatch]);
  const shownView = parts.root['data-view'];
  const focusKey = `${String(focusedDate.getTime())}|${shownView}|${String(visibleStart?.getTime())}`;
  return { element, disabled, readOnly, parts, view: shownView, focusKey };
}
