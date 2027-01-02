import type { ComponentPropsWithRef, FocusEvent, ReactNode, Ref } from 'react';
import type { DatePickerConfig, DatePickerLabels } from '@cocokits/machines/date-picker';
import type { PopoverChangeReason } from '@cocokits/machines/popover';
import type { CalendarDateInput, CalendarDay, CalendarDayConfig, CalendarView, DateRange } from '../calendar';
import type { CancelableChangeDetails } from '../internal/cancelable-change-details';
import type { RenderProp } from '../internal/render-element';
import type {
  FieldSegment,
  SegmentedFieldChangeDetails,
  SegmentedFieldChangeReason,
  SegmentedFieldElement,
  SegmentedFieldRenderProps,
} from '../internal/segmented-field.types';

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
 * Why the value of a Date picker changed.
 *
 * @cckValue user - The user typed into a segment, or picked a day in the calendar.
 * @cckValue form-reset - The form of the picker was reset.
 */
export type DatePickerChangeReason = SegmentedFieldChangeReason;

/** What `onValueChange` receives besides the value: the `reason` and the `event` behind the change. */
export type DatePickerChangeDetails = SegmentedFieldChangeDetails;

/**
 * Why the popup opened or closed.
 *
 * @cckValue trigger - The user pressed the trigger.
 * @cckValue close - A `Popover.Close` inside the popup was pressed.
 * @cckValue escape - The user pressed Escape.
 * @cckValue outside-press - The user pressed outside the popup.
 * @cckValue focus-out - Focus left the popup.
 * @cckValue field - The user pressed Alt and Arrow Down in a segment.
 * @cckValue select - The user picked a day and `closeOnSelect` is on.
 * @cckValue disabled - The picker became disabled or read-only.
 */
export type DatePickerOpenReason = PopoverChangeReason | 'field' | 'select' | 'disabled';

/**
 * What `onOpenChange` receives besides the open state: the `reason`, the `event` behind the change, and `cancel()`
 * to refuse it.
 */
export type DatePickerOpenDetails = CancelableChangeDetails<DatePickerOpenReason>;

/** The element that `ref` reaches, with the two methods of the picker: `focus()` and `reset()`. */
export type DatePickerElement = SegmentedFieldElement;

/**
 * The root props that the function form of `render` receives: the native props merged with the props of the
 * picker. Pass all of them, `children` and `ref` included, to one element.
 */
export type DatePickerRenderProps = SegmentedFieldRenderProps;

/** The attributes of the root that the picker renders itself, so a consumer value can never replace them. */
type DatePickerOmitted =
  | 'ref'
  | 'children'
  | 'color'
  | 'defaultValue'
  | 'id'
  | 'hidden'
  | 'role'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-describedby'
  | 'onFocus'
  | 'onBlur';

/**
 * Props that the Date picker and the Date range picker share. Native `div` props pass through to the root, and `ref`
 * reaches it. Name the picker with a `Label` inside a `FormField`, or with `aria-label` or `aria-labelledby`.
 */
export interface DatePickerBaseRootProps extends Omit<ComponentPropsWithRef<'div'>, DatePickerOmitted> {
  /**
   * The ref of the picker. It reaches the root element, with the methods `focus()` and `reset()` added.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly ref?: Ref<DatePickerElement> | Ref<HTMLDivElement> | undefined;
  /**
   * The parts of the picker. When not set, the root draws the default layout. It holds the field (two in a range
   * picker, with the separator), the trigger with its icon, and the popup with the calendar.
   *
   * @example
   * <DatePicker.Root aria-label="Birthday">
   *   <DatePicker.Field />
   *   <DatePicker.Trigger />
   *   <DatePicker.Content />
   * </DatePicker.Root>
   * @cckSemantic date-picker.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Whether the popup is open. Setting it makes the open state controlled.
   *
   * @remarks
   * If you do not update it after `onOpenChange`, the change still shows. A disabled or read-only picker never opens.
   * An open popup then closes and stays closed, also when you still pass `true`. The user opens it again, or you pass
   * `false` and then `true`.
   *
   * @cckSemantic date-picker.open
   * @defaultValue false
   */
  readonly open?: boolean | undefined;
  /**
   * The start state of a popup that you do not control with `open`. When not set, the popup starts closed.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultOpen?: boolean | undefined;
  /**
   * Called after the user opens or closes the popup. It receives the new state and a details object with `reason`,
   * `event` and `cancel()`. It is also called once when the picker becomes disabled or read-only and closes the popup.
   *
   * @remarks
   * That close has the reason `'disabled'` and no event, and cannot be refused. It is not called when you change `open`
   * yourself, with one exception. When you set `open` to `true` while the picker is disabled or read-only, it is
   * answered with one `false`. The answer comes at the latest when that state ends. An `open` of `true` in the first
   * render of such a picker is not reported.
   *
   * @example
   * <DatePicker.Root aria-label="Birthday" open={open} onOpenChange={(next) => setOpen(next)} />
   * @cckSemantic date-picker.openChange
   * @cckParity The change callback of this component.
   */
  readonly onOpenChange?: ((open: boolean, details: DatePickerOpenDetails) => void) | undefined;
  /**
   * Whether picking a day closes the popup. A range closes after the second day. When not set, the nearest
   * `DatePickerConfigProvider`, then the app-wide `datePicker` config applies.
   *
   * @remarks With `false`, the popup stays open after a pick.
   * @defaultValue true
   * @cckSemantic date-picker.closeOnSelect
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
   * The last day that is valid, as a `Date` or an ISO 8601 text. The calendar disables the days after it, and a
   * typed day after it is kept but the picker is invalid. When not set, there is no last day.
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
   * <DatePicker.Root aria-label="Visit" isDateUnavailable={(date) => date.getDay() === 0} />
   * @param date - The day to check, at local midnight.
   * @returns `true` when the day cannot be chosen.
   * @cckSemantic date-picker.blocking
   */
  readonly isDateUnavailable?: ((date: Date) => boolean) | undefined;
  /**
   * Tone, unavailable and description of a day in the calendar. It wins over the `dayConfig` of the Calendar config
   * as a whole. When not set, the Calendar config decides.
   *
   * @remarks It gets the day and returns its config, or `undefined` for none.
   * @remarks
   * The function runs for each drawn day on every render and must be pure.
   *
   * @example
   * <DatePicker.Root aria-label="Visit" dayConfig={(day) => (day.iso === '2026-12-25' ? { unavailable: true } : undefined)} />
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
   * @defaultValue 'day'
   * @cckSemantic date-picker.startView
   */
  readonly defaultView?: CalendarView | undefined;
  /**
   * How many months the calendar shows side by side. It is a whole number, 1 or more; a smaller number counts as 1.
   *
   * @defaultValue 1
   * @cckSemantic date-picker.numberOfMonths
   */
  readonly numberOfMonths?: number | undefined;
  /**
   * Whether the previous and next buttons of the calendar move by `numberOfMonths` instead of one month.
   *
   * @defaultValue false
   * @cckSemantic date-picker.pagedNavigation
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
   * replaces one text. When not set, the nearest `DatePickerConfigProvider`, then the app-wide `datePicker` config,
   * then the English texts apply.
   *
   * @example
   * <DatePicker.Root aria-label="Datum" labels={{ openCalendar: 'Kalender oeffnen' }} />
   * @cckSemantic date-picker.labels
   */
  readonly labels?: { readonly [Key in keyof DatePickerLabels]?: DatePickerLabels[Key] | undefined } | undefined;
  /**
   * The `id` of the picker. Inside a `FormField`, an `id` you write wins, and the `Label` follows it. When not set,
   * the picker inside a `FormField` gets `<fieldId>-control`, and outside one a generated id.
   *
   * @cckSemantic *.id
   */
  readonly id?: string | undefined;
  /**
   * The id of the form that owns the hidden inputs. When not set, the nearest form around the picker owns them.
   *
   * @cckSemantic *.form
   */
  readonly form?: string | undefined;
  /**
   * Names the picker when no `Label` does. Each segment is named by its unit and then by this text. When not set,
   * only `aria-labelledby` or the `Label` of the field names it.
   *
   * @cckSemantic *.ariaLabel
   */
  readonly 'aria-label'?: string | undefined;
  /**
   * The id of the element that names the picker. When not set, only `aria-label` or the `Label` of the field names
   * it.
   *
   * @cckSemantic *.ariaLabelledBy
   */
  readonly 'aria-labelledby'?: string | undefined;
  /**
   * The ids of the elements that describe the picker. Inside a `FormField`, the ids of its hints and then of its
   * errors follow them. When not set, only the picker describes it.
   *
   * @cckSemantic *.ariaDescribedBy
   */
  readonly 'aria-describedby'?: string | undefined;
  /**
   * Whether the picker is disabled. No segment takes focus and the popup never opens. A disabled `fieldset` around
   * it, or a disabled `FormField`, also disables it.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the picker is read-only. The user can focus a segment and move between segments, but nothing changes
   * and the popup never opens.
   *
   * @defaultValue false
   * @cckSemantic *.readOnly
   */
  readonly readOnly?: boolean | undefined;
  /**
   * Whether the picker must have a value before the form can submit. The hidden inputs get the native `required`,
   * and each segment gets `aria-required`.
   *
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid. The picker shows it only after the user leaves it or tries to submit the form.
   * A day before `min`, after `max` or unavailable also counts as invalid.
   *
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an async check of the value is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the user has left the picker. A value you pass wins. When not set, the picker sets it after focus first
   * leaves the segments, the trigger and the popup.
   */
  readonly touched?: boolean | undefined;
  /**
   * Whether the user has changed the value. A value you pass wins. When not set, the picker sets it after the first
   * change.
   */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user has tried to submit the form. A value you pass wins. When not set, a `submit` event of the form
   * sets it, and a form reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * Whether the picker is hidden. It sets the native `hidden`. When not set, the picker shows.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly hidden?: boolean | undefined;
  /**
   * Called when focus enters the picker from outside. It is not called when focus moves between its parts.
   *
   * @remarks
   * It is called once per visit. The popup is part of the visit: nothing is called while it is open or when it closes.
   *
   * @example
   * <DatePicker.Root aria-label="Visit" onFocus={(event) => console.log(event.type)} />
   * @cckSemantic none
   * @cckParity A native event of the element, called only when focus enters or leaves the whole picker.
   */
  readonly onFocus?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  /**
   * Called when focus leaves the picker. It is not called when focus moves between its parts.
   *
   * @remarks
   * It is called once per visit, and not while the popup is open or when it closes. Two cases end the visit after the
   * popup has closed. The picker became disabled or read-only while it was open, or your app moved the focus elsewhere
   * after a choice.
   *
   * `event.currentTarget` can be `null`, because the picker first waits to see where the focus ends. In the two cases
   * `event.target` can be the root; `event.relatedTarget` is then the element that has the focus, or `null`.
   *
   * @example
   * <DatePicker.Root aria-label="Visit" onBlur={(event) => console.log(event.type)} />
   * @cckSemantic none
   * @cckParity A native event of the element, called only when focus enters or leaves the whole picker.
   */
  readonly onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  /**
   * Replaces the root element. Pass an element, or a function of the root props that returns an element.
   *
   * When not set, the root is a `<div>`.
   *
   * @remarks
   * The parts stay. The function form does not work from a Server Component.
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<DatePickerRenderProps, undefined> | undefined;
}

/**
 * Props of the {@link DatePicker.Root}: one day.
 *
 * @cckPart root
 */
export interface DatePickerRootProps extends DatePickerBaseRootProps {
  /**
   * The value: a `Date`, an ISO text, or `null` for no day. Setting it makes the picker controlled.
   *
   * @remarks
   * If you do not update it after `onValueChange`, the change still shows. A half-filled picker keeps the last value, or
   * holds `null` when it had none; clearing every segment gives `null`. Picking a day keeps the time of the old value,
   * and starts at 00:00 from `null`.
   *
   * @cckSemantic *.value
   * @defaultValue null
   */
  readonly value?: Date | string | null | undefined;
  /**
   * The start value of a picker that you do not control with `value`. A form reset restores it. When not set, the
   * picker starts empty.
   *
   * @remarks `null` starts with an empty picker.
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: Date | string | null | undefined;
  /**
   * Called after the user changes the value, and after a form reset that changes the value. It receives the new
   * value (a new `Date`, or `null`) and a details object with the `reason` and the `event`. It is never called when
   * you change `value` yourself.
   *
   * @example
   * const [day, setDay] = useState<Date | null>(null);
   * <DatePicker.Root aria-label="Birthday" value={day} onValueChange={(next) => setDay(next)} />
   * @cckSemantic *.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?: ((value: Date | null, details: DatePickerChangeDetails) => void) | undefined;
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
   * <DatePicker.Root aria-label="Card expiry" minView="month" />
   * @cckSemantic date-picker.minView
   * @cckParity One value event reports a month or year pick; there are no separate month and year events.
   * @defaultValue 'day'
   */
  readonly minView?: CalendarView | undefined;
  /**
   * The `name` of the hidden form input. `FormData` then has the date as `YYYY-MM-DD`, or an empty text. When not
   * set, the input has no name and the form does not send the value.
   *
   * @defaultValue ''
   * @cckSemantic *.name
   */
  readonly name?: string | undefined;
}

/**
 * Props of the {@link DateRangePicker.Root}: a start and an end day.
 *
 * @cckPart root
 */
export interface DateRangePickerRootProps extends DatePickerBaseRootProps {
  /**
   * The value: `{ start, end }`, or `null` for no range. Setting it makes the picker controlled. Each day is a
   * `Date` or an ISO text.
   *
   * @remarks
   * If you do not update it after `onValueChange`, the change still shows. A range is reported when both fields are
   * complete, and `null` when both are empty; a half-typed range keeps the last value. A range whose start is after
   * its end is kept, and the picker is invalid.
   *
   * @cckSemantic *.value
   * @defaultValue null
   */
  readonly value?: DateRange<CalendarDateInput> | null | undefined;
  /**
   * The start value of a picker that you do not control with `value`. A form reset restores it. When not set, the
   * picker starts empty.
   *
   * @remarks `null` starts with an empty picker.
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: DateRange<CalendarDateInput> | null | undefined;
  /**
   * Called after the user changes the range, and after a form reset that changes the value. It receives the new
   * range (new `Date`s, or `null`) and a details object with the `reason` and the `event`. It is never called when
   * you change `value` yourself.
   *
   * @example
   * const [range, setRange] = useState<DateRange | null>(null);
   * <DateRangePicker.Root aria-label="Trip" value={range} onValueChange={(next) => setRange(next)} />
   * @cckSemantic *.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?: ((value: DateRange | null, details: DatePickerChangeDetails) => void) | undefined;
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
   * @defaultValue false
   * @cckSemantic date-picker.allowNonContiguousRanges
   */
  readonly allowNonContiguousRanges?: boolean | undefined;
}
