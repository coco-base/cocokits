import type { TimeFieldConfig, TimeFieldGranularity, TimeFieldLabels } from '@cocokits/machines/time-field';
import type {
  FieldSegment,
  SegmentType,
  SegmentedFieldBaseProps,
  SegmentedFieldEmits,
  SegmentedFieldInputBaseProps,
  SegmentedFieldSlotItem,
} from '../internal/segmented-field.types';

export type { FieldSegment, SegmentType, TimeFieldConfig, TimeFieldGranularity, TimeFieldLabels };

/** One entry of the `segments` that `TimeFieldRoot` gives its default slot. */
export type TimeFieldSegmentItem = SegmentedFieldSlotItem;

/**
 * A field for typing a time one unit at a time: hour, minute, an optional second and, in a 12-hour cycle, AM or PM.
 * The root is a `<div role="group">` that holds one segment for each unit and a hidden input for forms. The order,
 * the separators and the digits follow the locale.
 *
 * Each editable segment is a `spinbutton`. Type digits, or step with the arrow keys. Page Up and Page Down take a
 * larger step, Home and End go to the lowest and the highest number. Left and Right move between the segments.
 *
 * The value is a `Date`, or `null` for an empty field. A half-filled field keeps the last value, or holds `null`
 * when it had none, and clearing every segment gives `null`. The field changes only the time part of its value, so a
 * `Date` keeps its day, and a `null` value starts today. Bind it with `v-model`, or set `defaultValue` and let the
 * field keep it. A `min` or `max` never stops the user: a time outside them is kept, and the field is invalid.
 *
 * It takes part in native forms. With `name`, `FormData` has the time as `HH:mm` or `HH:mm:ss`, or an empty text.
 * With `required`, a native submit is blocked while the value is `null`. A form reset restores the start value.
 *
 * Inside a FormField, the Label names the field and a press on the box focuses the first segment. Outside one, give
 * it `aria-label` or `aria-labelledby`.
 *
 * To lay out the segments yourself, use the default slot: it gets `segments`, and each entry goes to a
 * `TimeFieldInput` as its `part`.
 *
 * @example
 * <TimeFieldRoot aria-label="Start" />
 * @example
 * <TimeFieldRoot aria-label="Start" v-slot="{ segments }">
 *   <TimeFieldInput v-for="s in segments" :key="s.id" :part="s.part" :segment-id="s.id" />
 * </TimeFieldRoot>
 *
 * @cckPart root
 */
export interface TimeFieldRootProps extends SegmentedFieldBaseProps {
  /**
   * The lowest allowed time of day, as a `Date`, an ISO text or a text such as `'09:00'`. A time before it is
   * accepted but the field is invalid. When not set, there is no lowest time.
   *
   * @cckSemantic time-field.min
   */
  readonly min?: Date | string | undefined;
  /**
   * The highest allowed time of day, as a `Date`, an ISO text or a text such as `'09:00'`. A time after it is
   * accepted but the field is invalid. When not set, there is no highest time.
   *
   * @cckSemantic time-field.max
   */
  readonly max?: Date | string | undefined;
  /**
   * The smallest unit the field shows: the hour, the minute or the second. When not set, the config gives it, then
   * `'minute'`.
   *
   * @example
   * <TimeFieldRoot aria-label="Lap time" granularity="second" />
   * @cckSemantic time-field.granularity
   * @defaultValue 'minute'
   */
  readonly granularity?: TimeFieldGranularity | undefined;
  /**
   * Whether the hours run from 1 to 12 with a day period (`12`) or from 0 to 23 (`24`). When not set, the config
   * gives it, then the locale.
   *
   * @example
   * <TimeFieldRoot aria-label="Start" :hour-cycle="24" />
   * @cckValue 12 - The hour runs 1 to 12 and a day period shows.
   * @cckValue 24 - The hour runs 0 to 23.
   * @cckSemantic time-field.hourCycle
   */
  readonly hourCycle?: 12 | 24 | undefined;
  /**
   * The texts of the field: the name of each segment, which a screen reader reads, and the text of an empty
   * segment. When not set, each text comes from the locale, then from the config, then from the defaults.
   *
   * @example
   * <TimeFieldRoot aria-label="Start" :labels="{ hourPlaceholder: 'hh', minutePlaceholder: 'mm' }" />
   * @cckSemantic time-field.labels
   */
  readonly labels?: Partial<TimeFieldLabels> | undefined;
}

/**
 * The events of the TimeFieldRoot.
 */
export type TimeFieldRootEmits = SegmentedFieldEmits;

/**
 * One segment of the time: an hour, a minute, a second or a day period, or the fixed text between two of them.
 * Renders a `<span>`.
 *
 * @remarks
 * An editable segment has `role="spinbutton"` and is named by its unit and the name of the field. A fixed text is
 * hidden from a screen reader. Its default slot replaces the text of the segment.
 *
 * @example
 * <TimeFieldRoot aria-label="Start" v-slot="{ segments }">
 *   <TimeFieldInput v-for="s in segments" :key="s.id" :part="s.part" :segment-id="s.id" />
 * </TimeFieldRoot>
 *
 * @cckPart segment
 */
export type TimeFieldInputProps = SegmentedFieldInputBaseProps;
