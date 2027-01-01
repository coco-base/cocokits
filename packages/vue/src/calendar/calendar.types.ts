import type { Component } from 'vue';
import type { DateRange, DayOfWeek } from '@cocokits/cdk/date';
import type {
  CalendarCellState,
  CalendarDay,
  CalendarDayConfig,
  CalendarLabels,
  CalendarView,
  CalendarWeekdayFormat,
  CalendarWeekdayState,
} from '@cocokits/machines/calendar';
import type { AsTag } from '@cocokits/vue-core';

export type {
  CalendarCellState,
  CalendarDay,
  CalendarDayConfig,
  CalendarLabels,
  CalendarView,
  CalendarWeekdayFormat,
  CalendarWeekdayState,
  DateRange,
};

/** A day as a `Date`, or as an ISO 8601 string such as `'2026-12-06'`. */
export type CalendarDateInput = Date | string;

/** What the default slot of a root and the parts that render an element share: the facts of the calendar. */
export interface CalendarSlotState {
  /**
   * The view that is shown.
   *
   * @cckSemantic none
   * @cckParity Slot prop: a fact of the calendar, for the content of the root.
   */
  readonly view: CalendarView;
  /**
   * Whether the calendar is disabled.
   *
   * @cckSemantic none
   * @cckParity Slot prop: a fact of the calendar, for the content of the root.
   */
  readonly disabled: boolean;
  /**
   * Whether the calendar is read-only.
   *
   * @cckSemantic none
   * @cckParity Slot prop: a fact of the calendar, for the content of the root.
   */
  readonly readonly: boolean;
}

/**
 * The props that choose the element of a part. A part whose element the behavior fixes, such as the grid, takes
 * neither.
 */
export interface CalendarElementProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the classes and the `data-*` attributes of the part. When not set, the part
   * renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The props that the Calendar and the Range calendar share. Name the calendar with `aria-label` or
 * `aria-labelledby` when the page has more than one.
 */
export interface CalendarRootBaseProps extends CalendarElementProps {
  /**
   * The start date of a calendar whose `v-model:focused-value` is not bound. It takes a `Date` or an ISO 8601
   * string. The value wins over it, and it has no effect after the user moved the focused date.
   *
   * When not set, the calendar starts on the value, else on today.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultFocusedValue?: CalendarDateInput | undefined;
  /**
   * The day that has the focus stop, bound with `v-model:focused-value`. Bind it to follow the visible month and
   * load its data.
   *
   * @remarks
   * The model changes when the user moves the focus with a key, a click or a page button. It never changes when you
   * write it yourself.
   *
   * When not set, the calendar keeps its own. It is the value (a range: its start), else `defaultFocusedValue`, else
   * today, and it follows them until the user moves it. After that a new value does not move it.
   *
   * @example
   * <CalendarRoot v-model:focused-value="month" />
   * <!-- In the script: const month = ref(new Date(2026, 11, 1)); -->
   * @cckSemantic calendar.focusedDate
   * @cckParity Bound with `v-model:focused-value`.
   */
  readonly focusedValue?: Date | undefined;
  /**
   * The modifiers of `v-model:focused-value`. Vue fills it. The component declares it so the modifiers do not reach
   * the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly focusedValueModifiers?: Record<string, true> | undefined;
  /**
   * The view that is shown, bound with `v-model:view`.
   *
   * @remarks
   * The model changes when the user changes the view with the view button or by picking a year or a month. It never
   * changes when you write it yourself.
   *
   * When not set, the calendar keeps its own view, which starts as `defaultView`.
   *
   * @example
   * <CalendarRoot v-model:view="view" />
   * <!-- In the script: const view = ref<CalendarView>('year'); -->
   * @cckSemantic calendar.view
   * @cckParity Bound with `v-model:view`.
   */
  readonly view?: CalendarView | undefined;
  /**
   * The modifiers of `v-model:view`. Vue fills it. The component declares it so the modifiers do not reach the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly viewModifiers?: Record<string, true> | undefined;
  /**
   * The start view of a calendar whose `v-model:view` is not bound.
   *
   * @defaultValue 'day'
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultView?: CalendarView | undefined;
  /**
   * The first day that can be picked, as a `Date` or an ISO 8601 string. A day before it is disabled, and so is the
   * previous button when the previous page is before it.
   *
   * When not set, there is no first day. `null` means there is no first day.
   *
   * @cckSemantic calendar.min
   */
  readonly min?: CalendarDateInput | null | undefined;
  /**
   * The last day that can be picked, as a `Date` or an ISO 8601 string. A day after it is disabled, and so is the
   * next button when the next page is after it.
   *
   * When not set, there is no last day. `null` means there is no last day.
   *
   * @cckSemantic calendar.max
   */
  readonly max?: CalendarDateInput | null | undefined;
  /**
   * Returns `true` for a day that cannot be selected. The day stays in the focus order so the user can read it. The
   * function runs for each drawn day on every render and must be pure.
   *
   * When not set, no day is blocked by a function.
   *
   * @example
   * <CalendarRoot :is-date-unavailable="(date) => date.getDay() === 0 || date.getDay() === 6" />
   * @param date - The day to check, at local midnight.
   * @returns `true` when the day cannot be selected.
   * @cckSemantic calendar.blocking
   */
  readonly isDateUnavailable?: ((date: Date) => boolean) | undefined;
  /**
   * Tone, unavailable and description of a day. The function runs for each drawn day on every render and must be
   * pure. When not set, the nearest `provideCalendarConfig`, then the app-wide `calendar` config applies.
   *
   * @remarks It gets the day and returns its config, or `undefined` for none.
   * @example
   * <CalendarRoot :day-config="(day) => (day.iso === '2026-12-25' ? { description: 'Holiday' } : undefined)" />
   * @param day - The day: its date, its ISO text, its weekday and whether it is a weekend day.
   * @returns The config of the day, or `undefined` for none.
   * @cckSemantic calendar.dayConfig
   */
  readonly dayConfig?: ((day: CalendarDay) => CalendarDayConfig | undefined) | undefined;
  /**
   * The texts of the calendar, such as the names of the buttons. Each key replaces one text; the others keep the
   * level below. When not set, the nearest `provideCalendarConfig`, then the app-wide `calendar` config, then the
   * English texts apply.
   *
   * @example
   * <CalendarRoot :labels="{ previousMonth: 'Vorheriger Monat', nextMonth: 'Naechster Monat' }" />
   * @cckSemantic calendar.labels
   */
  readonly labels?: { readonly [Key in keyof CalendarLabels]?: CalendarLabels[Key] | undefined } | undefined;
  /**
   * The first day of the week, 0 (Sunday) to 6 (Saturday). When not set, the nearest `provideCalendarConfig`, then
   * the app-wide `calendar` config, then the locale applies.
   *
   * @cckSemantic calendar.firstDayOfWeek
   */
  readonly firstDayOfWeek?: DayOfWeek | undefined;
  /**
   * The length of the weekday names. When not set, the nearest `provideCalendarConfig`, then the app-wide
   * `calendar` config applies.
   *
   * @defaultValue 'narrow'
   * @cckSemantic calendar.weekdayFormat
   */
  readonly weekdayFormat?: CalendarWeekdayFormat | undefined;
  /**
   * Whether every month shows six weeks. When not set, the nearest `provideCalendarConfig`, then the app-wide
   * `calendar` config applies. With `false`, a month shows only the weeks it needs.
   *
   * @defaultValue false
   * @cckSemantic calendar.fixedWeeks
   */
  readonly fixedWeeks?: boolean | undefined;
  /**
   * The locale of the names, the digits, the calendar, the week start and the weekend, such as `'de-DE'`. When not
   * set, the app-wide `locale`, then `'en-US'` applies.
   *
   * @remarks
   * `'fa-IR'` shows the Persian calendar. The value stays a `Date`.
   *
   * @cckSemantic calendar.locale
   */
  readonly locale?: string | undefined;
  /**
   * How many months the day view shows side by side. It is a whole number, 1 or more; a smaller number counts as 1.
   *
   * @defaultValue 1
   * @cckSemantic calendar.numberOfMonths
   */
  readonly numberOfMonths?: number | undefined;
  /**
   * Whether the previous and next buttons move by `numberOfMonths` instead of one month.
   *
   * @defaultValue false
   * @cckSemantic calendar.pagedNavigation
   */
  readonly pagedNavigation?: boolean | undefined;
  /**
   * Whether the calendar is disabled. The user cannot focus or pick a day, and the buttons do nothing.
   *
   * @defaultValue false
   * @cckSemantic calendar.disabled
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the calendar is read-only. The user can move around and page, but cannot pick a day.
   *
   * @defaultValue false
   * @cckSemantic calendar.readonly
   */
  readonly readonly?: boolean | undefined;
  /**
   * Whether the day with the focus stop takes the focus when the calendar mounts. It works at mount only: a later
   * change does nothing. A disabled calendar takes no focus.
   *
   * @defaultValue false
   * @cckSemantic calendar.focusOnMount
   */
  readonly autoFocus?: boolean | undefined;
}

/**
 * An inline calendar where the user picks one day. It renders a `<div role="group">` that holds the header and one
 * grid for each visible month, and gives the state to its parts.
 *
 * Without content, the root draws the default layout. Write the parts inside it to compose your own. Name the
 * calendar with `aria-label` or `aria-labelledby`. Bind the day with `v-model`; it is a `Date`, or `null` for no
 * day, and the time of the old value is kept.
 *
 * @example
 * <CalendarRoot v-model="date" aria-label="Appointment date" />
 * @example
 * <CalendarRoot v-model="date" aria-label="Appointment date">
 *   <CalendarHeader>
 *     <CalendarPrev />
 *     <CalendarViewTrigger>
 *       <CalendarHeading />
 *       <CalendarViewTriggerIcon />
 *     </CalendarViewTrigger>
 *     <CalendarNext />
 *   </CalendarHeader>
 *   <CalendarGrid>
 *     <CalendarGridHead>
 *       <CalendarHeadCell />
 *     </CalendarGridHead>
 *     <CalendarGridBody>
 *       <CalendarCell>
 *         <CalendarCellTrigger />
 *       </CalendarCell>
 *     </CalendarGridBody>
 *   </CalendarGrid>
 * </CalendarRoot>
 * @cckPart root
 */
export interface CalendarRootProps extends CalendarRootBaseProps {
  /**
   * The selected day, bound with `v-model`. `null` means no day is selected.
   *
   * When not set, the calendar keeps its own value, which starts as `defaultValue`.
   *
   * @remarks
   * If you listen for changes and do not accept one, the change still shows.
   *
   * @example
   * <CalendarRoot v-model="date" />
   * <!-- In the script: const date = ref<Date | null>(null); -->
   * @cckSemantic calendar.value
   * @cckParity Bound with `v-model`.
   * @cckDefaultDiffers The prop is unset when not given; the start value is `defaultValue`.
   */
  readonly modelValue?: Date | null | undefined;
  /**
   * The modifiers of `v-model`, as in `v-model.trim`. Vue fills it. The component declares it so the modifiers do
   * not reach the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start value of a calendar whose `v-model` is not bound. It takes a `Date` or an ISO 8601 string, and it is
   * read once, when the calendar is created.
   *
   * When not set, no day is selected. `null` starts with no day selected.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: CalendarDateInput | null | undefined;
  /**
   * The smallest view, and the view where a pick sets the value: `'day'`, `'month'` or `'year'`. With `'month'` or
   * `'year'` the user picks a whole month or year. The value is the first day of it, with the time of the old
   * value.
   *
   * @remarks
   * The view that is shown is never smaller than `minView`: a `view` that is smaller is shown as `minView` and is
   * not changed. With `'year'` the view button does nothing and has `aria-disabled="true"`. The Range calendar has
   * no `minView`.
   *
   * @defaultValue 'day'
   * @example
   * <CalendarRoot v-model="month" aria-label="Report month" min-view="month" />
   * <!-- In the script: const month = ref<Date | null>(null); -->
   * @cckSemantic calendar.minView
   * @cckParity One value event reports a month or year pick; there are no separate month and year events.
   */
  readonly minView?: CalendarView | undefined;
}

/**
 * An inline calendar where the user picks a start and an end day. It renders a `<div role="group">` that holds the
 * header and one grid for each visible month, and gives the state to its parts.
 *
 * The first pick sets the start; the range shows from there to the day under the pointer or the focus. The second
 * pick orders the two days and reports the range once. Escape drops the first pick. A range may not hold an
 * unavailable day unless `allowNonContiguousRanges` is set. It takes the same parts as `CalendarRoot`.
 *
 * @example
 * <RangeCalendarRoot v-model="range" aria-label="Trip dates" :number-of-months="2" />
 * @cckPart root
 */
export interface RangeCalendarRootProps extends CalendarRootBaseProps {
  /**
   * The selected range, bound with `v-model`. `null` means no range is selected.
   *
   * When not set, the calendar keeps its own value, which starts as `defaultValue`.
   *
   * @remarks
   * If you listen for changes and do not accept one, the change still shows.
   *
   * @example
   * <RangeCalendarRoot v-model="range" />
   * <!-- In the script: const range = ref<DateRange | null>(null); -->
   * @cckSemantic calendar.value
   * @cckParity Bound with `v-model`.
   * @cckDefaultDiffers The prop is unset when not given; the start value is `defaultValue`.
   */
  readonly modelValue?: DateRange | null | undefined;
  /**
   * The modifiers of `v-model`, as in `v-model.trim`. Vue fills it. The component declares it so the modifiers do
   * not reach the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start value of a calendar whose `v-model` is not bound. Both days take a `Date` or an ISO 8601 string, and
   * the value is read once, when the calendar is created.
   *
   * When not set, no range is selected. `null` starts with no day selected.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: DateRange<CalendarDateInput> | null | undefined;
  /**
   * Whether a range may hold an unavailable day. By default, the days beyond the first unavailable day on each side
   * of the first pick are disabled.
   *
   * @defaultValue false
   * @cckSemantic calendar.allowNonContiguousRanges
   */
  readonly allowNonContiguousRanges?: boolean | undefined;
}

/** The events of the {@link CalendarRootProps | CalendarRoot}. */
export interface CalendarRootEmits {
  /**
   * Emits with the selected day after the user picks one. `v-model` listens to it. The `Date` keeps the time of the
   * old value.
   *
   * @remarks
   * It is not emitted when you change `v-model` yourself, and not when the user picks the selected day again.
   *
   * @example
   * <CalendarRoot @update:model-value="(date) => console.log(date)" />
   * @cckSemantic calendar.valueChange
   * @cckParity The `update:modelValue` event is the only change event.
   */
  'update:modelValue': [value: Date];
  /**
   * Emits with the new focused date after the user moves it with a key, a click or a page button.
   * `v-model:focused-value` listens to it. It is not emitted when you change the model yourself.
   *
   * @example
   * <CalendarRoot @update:focused-value="(date) => loadEvents(date)" />
   * @cckSemantic calendar.focusedDateChange
   * @cckParity The `update:focusedValue` event is the only change event.
   */
  'update:focusedValue': [value: Date];
  /**
   * Emits with the new view after the user changes it with the view button or by picking a year or a month.
   * `v-model:view` listens to it. It is not emitted when you change the model yourself.
   *
   * @example
   * <CalendarRoot @update:view="(view) => console.log(view)" />
   * @cckSemantic calendar.viewChange
   * @cckParity The `update:view` event is the only change event.
   */
  'update:view': [view: CalendarView];
}

/** The events of the {@link RangeCalendarRootProps | RangeCalendarRoot}. */
export interface RangeCalendarRootEmits extends Omit<CalendarRootEmits, 'update:modelValue'> {
  /**
   * Emits once with `{ start, end }` in order after the user picks the second day. `v-model` listens to it. It is
   * not emitted for the first pick, and not when you change `v-model` yourself.
   *
   * @example
   * <RangeCalendarRoot @update:model-value="(range) => console.log(range.start, range.end)" />
   * @cckSemantic calendar.valueChange
   * @cckParity The `update:modelValue` event is the only change event.
   */
  'update:modelValue': [value: DateRange];
}
