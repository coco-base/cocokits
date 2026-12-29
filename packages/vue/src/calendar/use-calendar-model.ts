import { computed, inject, onMounted, shallowRef, useId, type ComputedRef, type ShallowRef } from 'vue';
import { coerceDate, type DateRange } from '@cocokits/cdk/date';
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
import { useLocale } from '@cocokits/vue-core';
import { CALENDAR_HOST_KEY } from '../internal/calendar-host';
import { useDefaultModel } from '../internal/use-default-model';
import { useCalendarConfig } from './calendar.config';
import type { CalendarDateInput, RangeCalendarRootProps } from './calendar.types';

/** The props both roots read; the value types differ, so the model works on `Date | DateRange`. */
export interface CalendarModelProps extends Omit<RangeCalendarRootProps, 'modelValue' | 'defaultValue'> {
  /** Only the Calendar reads it; the Range calendar keeps the day view. */
  readonly minView?: CalendarView | undefined;
  readonly modelValue?: Date | DateRange | null | undefined;
  readonly defaultValue?: CalendarDateInput | DateRange<CalendarDateInput> | null | undefined;
}

/** What the roots draw from. */
export interface CalendarModel {
  /** The props of every part. */
  readonly parts: ComputedRef<CalendarParts>;
  /** The shown view: never smaller than `minView`. */
  readonly view: ComputedRef<CalendarView>;
  /** A key that changes when the focused date, the view or the visible month changes. */
  readonly focusKey: ComputedRef<string>;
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

const sameTime = (a: Date | null | undefined, b: Date | null | undefined): boolean => a?.getTime() === b?.getTime();

/** A computed that keeps its previous `Date` while the new one is the same instant, so a new object does not re-render. */
function stableDate<T extends Date | null>(read: () => T): ComputedRef<T> {
  return computed<T>((previous) => {
    const next = read();
    return previous !== undefined && sameTime(previous, next) ? previous : next;
  });
}

/** A computed value that keeps its previous object while the day or both days are the same. */
function stableValue(read: () => Date | DateRange | null): ComputedRef<Date | DateRange | null> {
  const same = (a: Date | DateRange | null, b: Date | DateRange | null): boolean => {
    if (a === null || b === null) return a === b;
    if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && sameTime(a, b);
    return sameTime(a.start, b.start) && sameTime(a.end, b.end);
  };
  return computed((previous) => {
    const next = read();
    return previous !== undefined && same(previous, next) ? previous : next;
  });
}

/**
 * The state of a calendar: the value, the focused date and the view as models, the visible month, the range anchor
 * and preview, and the machine props of every part. A change the user makes goes through `dispatch` and is emitted;
 * a change the parent makes is never emitted.
 *
 * @internal
 * @param selection - One day or a range.
 * @param props - The props of the root.
 * @returns What the roots draw from.
 */
export function useCalendarModel(selection: CalendarSelection, props: CalendarModelProps): CalendarModel {
  const id = useId();
  const locale = useLocale(() => props.locale);
  const config = useCalendarConfig(() => ({
    firstDayOfWeek: props.firstDayOfWeek,
    weekdayFormat: props.weekdayFormat,
    fixedWeeks: props.fixedWeeks,
    labels: props.labels,
    dayConfig: props.dayConfig,
  }));
  const min = stableDate(() => coerceDate(props.min));
  const max = stableDate(() => coerceDate(props.max));

  // The clock is read here once, but the machine gets `today` only after mount, so the server marks no day.
  const created = new Date();
  const today = shallowRef<Date | undefined>(undefined);
  onMounted(() => {
    today.value = created;
  });

  // The start value may be an ISO string; `coerceValue` makes it a `Date`.
  const valueModel = useDefaultModel(props, 'modelValue', props.defaultValue as CalendarModelProps['modelValue']);
  const value = stableValue(() => coerceValue(selection, valueModel.value));
  // The model stays `undefined` until the user moves the focused date; until then the date follows the value.
  const focusModel = useDefaultModel(props, 'focusedValue', undefined);
  const viewModel = useDefaultModel(props, 'view', props.defaultView ?? 'day');
  const focusedDate = stableDate(() =>
    getInitialFocusedDate({
      value: focusModel.value === undefined ? value.value : undefined,
      startAt: focusModel.value ?? coerceDate(props.defaultFocusedValue),
      today: created,
      min: min.value,
      max: max.value,
    }),
  );
  const view = computed(() => viewModel.value ?? 'day');
  const visibleStart: ShallowRef<Date | undefined> = shallowRef(undefined);
  const anchor: ShallowRef<Date | null> = shallowRef(null);
  const preview: ShallowRef<Date | null> = shallowRef(null);

  const machineState = computed<MachineState>(() => ({
    id,
    selection,
    locale: locale.value,
    value: value.value,
    focusedDate: focusedDate.value,
    visibleStart: visibleStart.value,
    view: view.value,
    minView: selection === 'single' ? props.minView : undefined,
    min: min.value,
    max: max.value,
    isDateUnavailable: props.isDateUnavailable,
    numberOfMonths: props.numberOfMonths,
    pagedNavigation: props.pagedNavigation,
    allowNonContiguousRanges: props.allowNonContiguousRanges,
    disabled: props.disabled,
    readonly: props.readonly,
    today: today.value,
    anchor: anchor.value,
    preview: preview.value,
    firstDayOfWeek: config.value.firstDayOfWeek,
    weekdayFormat: config.value.weekdayFormat,
    fixedWeeks: config.value.fixedWeeks,
    labels: config.value.labels,
    dayConfig: config.value.dayConfig,
  }));

  const host = inject(CALENDAR_HOST_KEY, undefined);
  function dispatch(event: CalendarEvent): void {
    const state = machineState.value;
    const result = transitionCalendar(state, event);
    if (result.anchor !== undefined) anchor.value = result.anchor;
    if (result.preview !== undefined) preview.value = result.preview;
    if (result.visibleStart !== undefined) visibleStart.value = result.visibleStart;
    if (result.focusedDate !== undefined && !sameTime(result.focusedDate, state.focusedDate)) {
      focusModel.value = result.focusedDate;
    }
    if (result.view !== undefined) viewModel.value = result.view;
    if (result.value !== undefined) valueModel.value = result.value;
    if (isPickedAgain(state, event)) host?.onPickedAgain();
  }

  const parts = computed(() => getCalendarProps(machineState.value, dispatch));
  const shownView = computed(() => parts.value.root['data-view']);
  const focusKey = computed(
    () => `${String(focusedDate.value.getTime())}|${shownView.value}|${String(visibleStart.value?.getTime())}`,
  );
  return { parts, view: shownView, focusKey };
}
