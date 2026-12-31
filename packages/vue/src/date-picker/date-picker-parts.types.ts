import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type { DatePickerPosition } from '@cocokits/machines/date-picker';
import type { PopoverContentEmits, PopoverContentProps } from '../popover';
import type { FieldSegment, SegmentedFieldInputBaseProps } from '../internal/segmented-field.types';

/**
 * Props that a part that renders an element shares: the tag to render, or the child to merge onto. Exported so the
 * declarations of the parts can name it; not part of the entry point.
 *
 * @internal
 */
export interface DatePickerElementProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its attributes, state and
   * handlers. It is ignored with `asChild`.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether to render no element of its own and merge the part's attributes and handlers onto the single child of
   * its default slot.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/** One entry of the `segments` that `DatePickerField` gives its default slot. */
export type DatePickerSegmentItem = FieldSegment;

/**
 * The segments of one date: year, month and day in the order of the locale, and the fixed text between them. It
 * renders a `<span>` that holds one `<span>` for each segment. A range picker has two, named by `position`.
 *
 * Use the default slot to lay out the segments yourself: it gets `segments`, and each entry goes to a
 * `DatePickerInput` as its `segment`.
 *
 * @example
 * <DatePickerField v-slot="{ segments }">
 *   <DatePickerInput v-for="s in segments" :key="s.id" :segment="s" />
 * </DatePickerField>
 *
 * @cckPart field
 */
export interface DatePickerFieldProps extends DatePickerElementProps {
  /**
   * Which date of the picker the field holds. A Date picker has one field, `start`; a range picker has `start` and
   * `end`.
   *
   * @cckSemantic none
   * @cckParity The field of this date; a range picker has two.
   * @defaultValue 'start'
   */
  readonly position?: DatePickerPosition | undefined;
}

/**
 * One segment of the date: a year, a month or a day, or the fixed text between two of them. Renders a `<span>`.
 *
 * @remarks
 * An editable segment has `role="spinbutton"` and is named by its unit and the name of the picker. A fixed text is
 * hidden from a screen reader. Its default slot replaces the text of the segment.
 *
 * @example
 * <DatePickerField v-slot="{ segments }">
 *   <DatePickerInput v-for="s in segments" :key="s.id" :segment="s" />
 * </DatePickerField>
 *
 * @cckPart segment
 */
export type DatePickerInputProps = SegmentedFieldInputBaseProps;

/**
 * The text between the two fields of a range picker. It renders a `<span aria-hidden="true">` with an en dash. Give it
 * content in its default slot to write another text, such as "to".
 *
 * @example
 * <DatePickerSeparator>to</DatePickerSeparator>
 *
 * @cckPart separator
 */
export type DatePickerSeparatorProps = DatePickerElementProps;

/**
 * The button that opens and closes the popup. It is disabled while the picker is disabled or read-only. Its name is
 * the `openCalendar` text.
 *
 * It is the trigger of the popup, so it also has the class, `aria-haspopup="dialog"`, `aria-expanded` and
 * `data-state` of a `PopoverTrigger`. It draws the `DatePickerTriggerIcon` when it has no content. Native button
 * attributes and listeners fall through to it.
 *
 * @example
 * <DatePickerTrigger />
 *
 * @cckPart trigger
 */
export type DatePickerTriggerProps = DatePickerElementProps;

/**
 * The icon in the trigger. It renders a `<span aria-hidden="true">` that holds an icon drawn with `SvgIcon`: your
 * content, else the icon the theme names in `components['date-picker'].icons`, else `calendar`.
 *
 * @remarks A theme icon must be registered, for example with `IconProvider`.
 *
 * @example
 * <DatePickerTriggerIcon />
 *
 * @cckPart triggerIcon
 */
export type DatePickerTriggerIconProps = DatePickerElementProps;

/**
 * The popup. It is the content of the popup, so it takes the props and events of a `PopoverContent`.
 *
 * It also has the class, `role="dialog"`, `aria-modal="true"` and the `data-*` of that part. It renders in the overlay container, only while open. It draws the `DatePickerCalendar` when it has no content.
 * Write the `DatePickerCalendar` first, then your own content, such as a `PopoverClose` button.
 *
 * The popup is modal: the page outside is inert and does not scroll, and Tab stays inside. On open, focus goes to the
 * focused day of the calendar, or to the first control when the content shows no day. To move it yourself, call
 * `preventDefault()` on the event of `open-auto-focus`. On close, focus returns to the trigger.
 *
 * @example
 * <DatePickerContent side="top" />
 *
 * @cckPart content
 */
export interface DatePickerContentProps extends PopoverContentProps {
  /**
   * The gap in pixels between the box of the picker and the popup. When not set, the popup takes the `--side-offset`
   * value of the theme.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly sideOffset?: number | undefined;
  /**
   * How far, in pixels, the popup moves along the edge of the box, away from the aligned edge. It has no effect with
   * `align="center"` and `align="stretch"`.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   * @defaultValue 0
   */
  readonly alignOffset?: number | undefined;
  /**
   * How the popup lines up along the edge of the box; it moves the popup, not its text. It moves to stay in view, and `data-align` gives the result.
   * The `align` of a popover config does not change it.
   *
   * @defaultValue 'start'
   */
  readonly align?: PopoverContentProps['align'];
}

/** The events of the {@link DatePickerContentProps | DatePickerContent}: those of the `PopoverContent`. */
export type DatePickerContentEmits = PopoverContentEmits;

/**
 * The calendar in the popup: a `CalendarRoot`, or a `RangeCalendarRoot` in a range picker, bound to the value and to
 * the options of the picker. Without content it draws the default layout of the calendar; write the `Calendar*` parts
 * in its default slot to change it.
 *
 * Picking a day sets the value and, with `closeOnSelect`, closes the popup. Picking the selected day again changes no
 * value, and closes the popup too. The calendar starts on the value, else on the start date, else on today, each time
 * the popup opens.
 *
 * @example
 * <DatePickerCalendar>
 *   <CalendarHeader>
 *     <CalendarPrev />
 *     <CalendarHeading />
 *     <CalendarNext />
 *   </CalendarHeader>
 *   <CalendarGrid />
 * </DatePickerCalendar>
 *
 * @cckPart calendar
 */
export type DatePickerCalendarProps = object;
