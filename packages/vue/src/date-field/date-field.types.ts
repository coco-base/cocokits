import type { DateFieldConfig, DateFieldLabels } from '@cocokits/machines/date-field';
import type {
  FieldSegment,
  SegmentType,
  SegmentedFieldBaseProps,
  SegmentedFieldEmits,
  SegmentedFieldInputBaseProps,
  SegmentedFieldSlotItem,
} from '../internal/segmented-field.types';

export type { DateFieldConfig, DateFieldLabels, FieldSegment, SegmentType };

/** One entry of the `segments` that `DateFieldRoot` gives its default slot. */
export type DateFieldSegmentItem = SegmentedFieldSlotItem;

/**
 * A field for typing a date one unit at a time: year, month and day. The root is a `<div role="group">` that holds
 * one segment for each unit and a hidden input for forms. The order, the separators and the digits follow the
 * locale, and so does the calendar: a `fa-IR` field shows the Persian year, month and day.
 *
 * Each editable segment is a `spinbutton`. Type digits, or step with the arrow keys. Page Up and Page Down take a
 * larger step, Home and End go to the lowest and the highest number. Left and Right move between the segments.
 *
 * The value is a `Date`, or `null` for an empty field. A half-filled field keeps the last value, or holds `null`
 * when it had none, and clearing every segment gives `null`. The field changes only the date part of its value, so a
 * `Date` that has a time keeps it. A `null` value starts at 00:00. Bind it with `v-model`, or set `defaultValue` and
 * let the field keep it. A `min` or `max` never stops the user: a date outside them is kept, and the field is
 * invalid.
 *
 * It takes part in native forms. With `name`, `FormData` has the date as `YYYY-MM-DD`, or an empty text. With
 * `required`, a native submit is blocked while the value is `null`. A form reset restores the start value.
 *
 * Inside a FormField, the Label names the field and a press on the box focuses the first segment. Outside one, give
 * it `aria-label` or `aria-labelledby`.
 *
 * To lay out the segments yourself, use the default slot: it gets `segments`, and each entry goes to a
 * `DateFieldInput` as its `part`.
 *
 * @example
 * <DateFieldRoot aria-label="Birthday" default-value="2026-12-05" />
 * @example
 * <DateFieldRoot aria-label="Birthday" v-slot="{ segments }">
 *   <DateFieldInput v-for="s in segments" :key="s.id" :part="s.part" :segment-id="s.id" />
 * </DateFieldRoot>
 *
 * @cckPart root
 */
export interface DateFieldRootProps extends SegmentedFieldBaseProps {
  /**
   * The lowest allowed date, as a `Date` or an ISO text. A date before it is still accepted; the field is then
   * invalid. When not set, there is no lowest day.
   *
   * @remarks Only the day counts, not the time.
   * @cckSemantic date-field.min
   */
  readonly min?: Date | string | undefined;
  /**
   * The highest allowed date, as a `Date` or an ISO text. A date after it is still accepted; the field is then
   * invalid. When not set, there is no highest day.
   *
   * @remarks Only the day counts, not the time.
   * @cckSemantic date-field.max
   */
  readonly max?: Date | string | undefined;
  /**
   * The texts of the field: the name of each segment, which a screen reader reads, and the text of an empty
   * segment. When not set, each text comes from the locale, then from the config, then from the defaults.
   *
   * @example
   * <DateFieldRoot aria-label="Birthday" :labels="{ yearPlaceholder: 'jjjj', monthPlaceholder: 'mm' }" />
   * @cckSemantic date-field.labels
   */
  readonly labels?: Partial<DateFieldLabels> | undefined;
}

/**
 * The events of the DateFieldRoot.
 */
export type DateFieldRootEmits = SegmentedFieldEmits;

/**
 * One segment of the date: a year, a month or a day, or the fixed text between two of them. Renders a `<span>`.
 *
 * @remarks
 * An editable segment has `role="spinbutton"` and is named by its unit and the name of the field. A fixed text is
 * hidden from a screen reader. Its default slot replaces the text of the segment.
 *
 * @example
 * <DateFieldRoot aria-label="Birthday" v-slot="{ segments }">
 *   <DateFieldInput v-for="s in segments" :key="s.id" :part="s.part" :segment-id="s.id" />
 * </DateFieldRoot>
 *
 * @cckPart segment
 */
export type DateFieldInputProps = SegmentedFieldInputBaseProps;
