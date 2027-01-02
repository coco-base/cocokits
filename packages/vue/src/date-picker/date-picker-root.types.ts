import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type { DatePickerConfig, DatePickerLabels } from '@cocokits/machines/date-picker';
import type { CalendarDateInput, CalendarDay, CalendarDayConfig, CalendarView, DateRange } from '../calendar';
import type { FieldSegment } from '../internal/segmented-field.types';

export type {
  CalendarDay,
  CalendarDayConfig,
  CalendarView,
  DateRange,
  DatePickerConfig,
  DatePickerLabels,
  FieldSegment,
};

/**
 * Props that the Date picker and the Date range picker share. The root is a `<div role="group">` that holds the
 * fields, the trigger and the hidden form inputs. Name it with a `Label` inside a `FormField`, or with `aria-label`
 * or `aria-labelledby`.
 */
export interface DatePickerBaseRootProps {
  /**
   * The `id` of the picker. Inside a FormField, an `id` you write wins, and the Label follows it. When not set, the
   * picker inside a FormField gets `<fieldId>-control`, and outside one a generated id.
   *
   * @cckSemantic *.id
   */
  readonly id?: string | undefined;
  /**
   * The ids of the elements that describe the picker. Inside a FormField, the ids of its hints and then of its errors
   * follow them. When not set, only the picker describes it.
   *
   * @cckSemantic *.ariaDescribedBy
   * @remarks Write it as `aria-describedby` in a template. The prop is its camel-case form.
   */
  readonly ariaDescribedby?: string | undefined;
  /**
   * Names the picker when no Label does. Each segment is named by its unit and then by this text. When not set, only
   * `ariaLabelledby` or the Label of the field names it.
   *
   * @cckSemantic *.ariaLabel
   * @remarks Write it as `aria-label` in a template. The prop is its camel-case form.
   */
  readonly ariaLabel?: string | undefined;
  /**
   * The ids of the elements that name the picker. When not set, only `ariaLabel` or the Label of the field names it.
   *
   * @cckSemantic *.ariaLabelledBy
   * @remarks Write it as `aria-labelledby` in a template. The prop is its camel-case form.
   */
  readonly ariaLabelledby?: string | undefined;
  /**
   * Whether the popup is open, bound with `v-model:open`. When not set, the picker keeps its own state, which starts
   * as `defaultOpen`.
   *
   * @remarks
   * If you listen for changes and do not accept one, the change still shows. The popup mounts after hydration, so a
   * picker that is open on the server renders it closed.
   *
   * A disabled or read-only picker never opens, and an open popup closes and emits `false`. It stays closed after that,
   * also when you still pass `true`. The user opens it again, or you pass `false` and then `true`.
   *
   * @cckSemantic date-picker.open
   * @cckParity Bound with `v-model:open`.
   * @defaultValue false
   */
  readonly open?: boolean | undefined;
  /**
   * The modifiers of `v-model:open`. The framework fills it. The component declares it so the modifiers do not reach
   * the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly openModifiers?: Record<string, true> | undefined;
  /**
   * The start state of a popup whose `v-model:open` is not bound. It is read once, when the picker is created.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   * @defaultValue false
   */
  readonly defaultOpen?: boolean | undefined;
  /**
   * Whether picking a day closes the popup. A range closes after the second day. When not set, the nearest
   * `provideDatePickerConfig`, then the app-wide `datePicker` config applies.
   *
   * @remarks With `false`, the popup stays open after a pick.
   * @cckSemantic date-picker.closeOnSelect
   * @defaultValue true
   */
  readonly closeOnSelect?: boolean | undefined;
  /**
   * The first day that is valid, as a `Date` or an ISO 8601 text. The calendar disables the days before it, and a
   * typed day before it is kept but the picker is invalid. When not set, there is no first day.
   *
   * @remarks `null` means there is no first day.
   * @cckSemantic date-picker.min
   */
  readonly min?: CalendarDateInput | null | undefined;
  /**
   * The last day that is valid, as a `Date` or an ISO 8601 text. The calendar disables the days after it, and a typed
   * day after it is kept but the picker is invalid. When not set, there is no last day.
   *
   * @remarks `null` means there is no last day.
   * @cckSemantic date-picker.max
   */
  readonly max?: CalendarDateInput | null | undefined;
  /**
   * Returns `true` for a day that cannot be chosen. A typed day it blocks is kept, and the picker is invalid. When not
   * set, every day can be chosen.
   *
   * @remarks
   * The function runs for each drawn day on every render and must be pure.
   *
   * @example
   * <DatePickerRoot aria-label="Visit" :is-date-unavailable="(date) => date.getDay() === 0" />
   * @param date - The day to check, at local midnight.
   * @returns `true` when the day cannot be chosen.
   * @cckSemantic date-picker.blocking
   */
  readonly isDateUnavailable?: ((date: Date) => boolean) | undefined;
  /**
   * Tone, unavailable and description of a day in the calendar. It wins over the `dayConfig` of the Calendar config as
   * a whole. When not set, the Calendar config decides.
   *
   * @remarks It gets the day and returns its config, or `undefined` for none.
   * @remarks
   * The function runs for each drawn day on every render and must be pure.
   *
   * @example
   * <DatePickerRoot aria-label="Visit" :day-config="(day) => (day.iso === '2026-12-25' ? { unavailable: true } : undefined)" />
   * @param day - The day: its date, its ISO text, its weekday and whether it is a weekend day.
   * @returns The config of the day, or `undefined` for none.
   * @cckSemantic date-picker.dayConfig
   */
  readonly dayConfig?: ((day: CalendarDay) => CalendarDayConfig | undefined) | undefined;
  /**
   * The day the calendar starts on each time it opens, when the picker has no value (a range: no start). It takes a
   * `Date` or an ISO 8601 text. When not set, the calendar starts on the value, else on today.
   *
   * @cckSemantic date-picker.startDate
   */
  readonly defaultFocusedValue?: CalendarDateInput | undefined;
  /**
   * The view the calendar starts in each time it opens.
   *
   * @cckSemantic date-picker.startView
   * @defaultValue 'day'
   */
  readonly defaultView?: CalendarView | undefined;
  /**
   * How many months the calendar shows side by side. It is a whole number, 1 or more; a smaller number counts as 1.
   *
   * @cckSemantic date-picker.numberOfMonths
   * @defaultValue 1
   */
  readonly numberOfMonths?: number | undefined;
  /**
   * Whether the previous and next buttons of the calendar move by `numberOfMonths` instead of one month.
   *
   * @cckSemantic date-picker.pagedNavigation
   * @defaultValue false
   */
  readonly pagedNavigation?: boolean | undefined;
  /**
   * The BCP 47 language tag, such as `'de-DE'`. It sets the order of the segments, the separators, the digits and the
   * calendar. When not set, the app-wide locale gives the tag.
   *
   * @cckSemantic *.locale
   */
  readonly locale?: string | undefined;
  /**
   * The texts of the picker: the names of the trigger, the popup and, in a range picker, the two fields. Each key
   * replaces one text. When not set, the nearest `provideDatePickerConfig`, then the app-wide `datePicker` config,
   * then the English texts apply.
   *
   * @example
   * <DatePickerRoot aria-label="Datum" :labels="{ openCalendar: 'Kalender oeffnen' }" />
   * @cckSemantic date-picker.labels
   */
  readonly labels?: { readonly [Key in keyof DatePickerLabels]?: DatePickerLabels[Key] | undefined } | undefined;
  /**
   * The id of the form that owns the hidden inputs. When not set, the form around the picker owns them.
   *
   * @cckSemantic *.form
   * @cckParity A native attribute of the hidden input that carries the value.
   */
  readonly form?: string | undefined;
  /**
   * Whether the picker is disabled. No segment takes focus and the popup never opens. A disabled `fieldset` around
   * it, or a disabled FormField, also disables it.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the picker is read-only. A segment still takes focus and the arrows still move between segments, but
   * nothing changes and the popup never opens.
   *
   * @cckSemantic *.readOnly
   * @cckParity Spelled as the native `readonly` attribute.
   * @defaultValue false
   */
  readonly readonly?: boolean | undefined;
  /**
   * Whether the picker must have a value before the form can submit. The hidden inputs get the native `required`, and
   * each segment gets `aria-required`.
   *
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid. The picker shows it only after the user leaves it or tries to submit the form. A
   * day before `min`, after `max` or unavailable also counts as invalid.
   *
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an asynchronous check of the value is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the picker is hidden. It sets the native `hidden` attribute on the root.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   * @defaultValue false
   */
  readonly hidden?: boolean | undefined;
  /** Whether the user left the picker. When not set, the picker sets it after focus first leaves it. */
  readonly touched?: boolean | undefined;
  /** Whether the user changed the value. When not set, the picker sets it after the first change. */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user tried to submit the form of the picker. When not set, a `submit` event of the form sets it, and a
   * reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * The tag or component to render as the root. The fields, the trigger and the hidden inputs stay inside it.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   * @defaultValue 'div'
   */
  readonly as?: AsTag | Component | undefined;
}

/**
 * A form control for one day: the user types into the segments of a field, or opens a calendar in a popup with the
 * trigger. The root is a `<div role="group">` that holds the field, the trigger and the hidden form input.
 *
 * Without content, the root draws the default layout: the field, the trigger with its icon, and the popup with the
 * calendar. Write the parts inside it to compose your own. Bind the day with `v-model`; it is a `Date`, or `null`.
 * Picking a day keeps the time of the old value.
 *
 * @example
 * <DatePickerRoot v-model="day" aria-label="Birthday" />
 * @example
 * <DatePickerRoot v-model="day" aria-label="Birthday">
 *   <DatePickerField v-slot="{ segments }">
 *     <DatePickerInput v-for="s in segments" :key="s.id" :segment="s" />
 *   </DatePickerField>
 *   <DatePickerTrigger>
 *     <DatePickerTriggerIcon />
 *   </DatePickerTrigger>
 *   <DatePickerContent>
 *     <DatePickerCalendar />
 *   </DatePickerContent>
 * </DatePickerRoot>
 *
 * @cckPart root
 */
export interface DatePickerRootProps extends DatePickerBaseRootProps {
  /**
   * The value, bound with `v-model`: a `Date`, an ISO text, or `null` for no day. When not set, the picker keeps its
   * own value, which starts as `defaultValue`.
   *
   * @remarks
   * If you listen for changes and do not accept one, the change still shows. A half-filled picker keeps the last value,
   * or holds `null` when it had none. Clearing every segment gives `null`. Picking a day keeps the time of the old value, and starts at 00:00 from `null`.
   *
   * @cckSemantic *.value
   * @cckParity Bound with `v-model`.
   * @defaultValue null
   */
  readonly modelValue?: Date | string | null | undefined;
  /**
   * The modifiers of `v-model`. The framework fills it. The component declares it so the modifiers do not reach the
   * DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start value of a picker whose `v-model` is not bound: a `Date`, an ISO text or `null`. It is read once, when
   * the picker is created, and a form reset restores it.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue null
   */
  readonly defaultValue?: Date | string | null | undefined;
  /**
   * The finest view of the calendar. The segments are the units of that view and coarser: `'month'` shows year and
   * month, `'year'` shows the year only. When not set, the picker picks days.
   *
   * @remarks
   * It goes to the calendar, where a pick in this view sets the value and closes the popup. A typed month or year
   * gives the same `Date` as a pick of it. That is its first day with the time of the old value. When that day is
   * before `min`, it becomes `min`. `isDateUnavailable` and `dayConfig` judge days only, so they are not read with
   * `'month'` or `'year'`. A value from code is shown by its month or year and is not changed.
   *
   * @example
   * <DatePickerRoot aria-label="Card expiry" min-view="month" />
   * @cckSemantic date-picker.minView
   * @cckParity One value event reports a month or year pick; there are no separate month and year events.
   * @defaultValue 'day'
   */
  readonly minView?: CalendarView | undefined;
  /**
   * The name under which the form submits the value. `FormData` has the date as `YYYY-MM-DD`, or an empty text. When
   * not set, the form does not send the value.
   *
   * @cckSemantic *.name
   * @cckParity A native attribute of the hidden input that carries the value.
   * @defaultValue ''
   */
  readonly name?: string | undefined;
}

/**
 * A form control for a start and an end day: two fields, a separator, a trigger and a range calendar in a popup. The
 * root is a `<div role="group">`.
 *
 * Without content, the root draws the default layout. Write the parts inside it to compose your own. Bind the range
 * with `v-model`; it is `{ start, end }`, or `null`. A range is reported when both fields are complete, and `null`
 * when both are empty. A half-typed range keeps the last value.
 *
 * @example
 * <DateRangePickerRoot v-model="range" aria-label="Trip dates" />
 * @example
 * <DateRangePickerRoot v-model="range" aria-label="Trip dates">
 *   <DatePickerField position="start" />
 *   <DatePickerSeparator>to</DatePickerSeparator>
 *   <DatePickerField position="end" />
 *   <DatePickerTrigger />
 *   <DatePickerContent />
 * </DateRangePickerRoot>
 *
 * @cckPart root
 */
export interface DateRangePickerRootProps extends DatePickerBaseRootProps {
  /**
   * The value, bound with `v-model`: `{ start, end }`, or `null` for no range. When not set, the picker keeps its own
   * value, which starts as `defaultValue`.
   *
   * @remarks
   * If you listen for changes and do not accept one, the change still shows. A range whose start is after its end is
   * kept, and the picker is invalid.
   *
   * @cckSemantic *.value
   * @cckParity Bound with `v-model`.
   * @defaultValue null
   */
  readonly modelValue?: DateRange<CalendarDateInput> | null | undefined;
  /**
   * The modifiers of `v-model`. The framework fills it. The component declares it so the modifiers do not reach the
   * DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start value of a picker whose `v-model` is not bound: `{ start, end }` or `null`. It is read once, when the
   * picker is created, and a form reset restores it.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue null
   */
  readonly defaultValue?: DateRange<CalendarDateInput> | null | undefined;
  /**
   * The `name` of the hidden input of the start date. When not set, the input has no name and the form does not send
   * the start date.
   *
   * @cckSemantic date-picker.startName
   */
  readonly startName?: string | undefined;
  /**
   * The `name` of the hidden input of the end date. When not set, the input has no name and the form does not send
   * the end date.
   *
   * @cckSemantic date-picker.endName
   */
  readonly endName?: string | undefined;
  /**
   * Whether a range may hold an unavailable day. When not set, the days past the first unavailable day on each side
   * of the first pick are disabled. A typed range over an unavailable day is then invalid.
   *
   * @cckSemantic date-picker.allowNonContiguousRanges
   * @defaultValue false
   */
  readonly allowNonContiguousRanges?: boolean | undefined;
}

/** The change events of the Date picker. */
export interface DatePickerRootEmits {
  /**
   * Emits the new value for `v-model` after the user types a complete date or picks a day. A form reset emits it only
   * when it changes the value. The value is a new `Date`, or `null` when no segment has a value.
   *
   * @remarks
   * It never fires when your code sets the value.
   *
   * @example
   * <DatePickerRoot aria-label="Birthday" :model-value="day" @update:model-value="(next) => (day = next)" />
   * @cckSemantic *.valueChange
   * @cckParity The `update:modelValue` event is the only change event; it carries the value only.
   */
  'update:modelValue': [value: Date | null];
  /**
   * Emits the new open state for `v-model:open` after the user opens or closes the popup. It also emits
   * `false` when the picker becomes disabled or read-only and closes the popup.
   *
   * @remarks
   * It is not emitted when you change `open` yourself, with one exception. When you set `open` to `true` while the
   * picker is disabled or read-only, it is answered with one `false`. The answer comes at the latest when that state
   * ends. An `open` of `true` in the first render of such a picker is not reported.
   *
   * @example
   * <DatePickerRoot aria-label="Birthday" :open="open" @update:open="(next) => (open = next)" />
   * @cckSemantic date-picker.openChange
   * @cckParity The `update:open` event is the only change event; it carries no reason.
   */
  'update:open': [open: boolean];
  /**
   * Emits when focus enters the picker from outside, once per visit. It does not fire while focus moves between the
   * segments, the trigger and the popup, or when the popup closes. A popup that your code opens starts the visit.
   *
   * @example
   * <DatePickerRoot v-model="day" aria-label="Birthday" @focus="onFocus" />
   * @cckSemantic none
   * @cckParity A native event of the element, reported only when focus enters the whole picker.
   */
  focus: [event: FocusEvent];
  /**
   * Emits when focus leaves the picker, once per visit. It does not fire while focus moves inside the picker, so a
   * form library can mark the picker touched from it. Nothing fires while the popup is open or on its close.
   *
   * @remarks
   * Two cases end the visit as the popup closes, and it fires. The picker became disabled or read-only while the popup
   * was open, or your code moved the focus elsewhere after a choice. `event.target` can then be the root, and
   * `event.relatedTarget` the element that has the focus now, or `null` when none has it. In every case
   * `event.currentTarget` can be `null` in the handler.
   *
   * @example
   * <DatePickerRoot v-model="day" aria-label="Birthday" @blur="touched = true" />
   * @cckSemantic none
   * @cckParity A native event of the element, reported only when focus leaves the whole picker.
   */
  blur: [event: FocusEvent];
}

/** The change events of the Date range picker. */
export interface DateRangePickerRootEmits extends Omit<DatePickerRootEmits, 'update:modelValue'> {
  /**
   * Emits the new range for `v-model` once both fields are complete, or `null` once both are empty. It follows the
   * user typing or picking the second day, and a form reset that changes the value.
   *
   * @remarks
   * The days are new `Date`s. It never fires when your code sets the value.
   *
   * @example
   * <DateRangePickerRoot aria-label="Trip" :model-value="range" @update:model-value="(next) => (range = next)" />
   * @cckSemantic *.valueChange
   * @cckParity The `update:modelValue` event is the only change event; it carries the value only.
   */
  'update:modelValue': [value: DateRange | null];
}
