import type { ReactElement } from 'react';
import type { FieldSegment, SegmentType } from '@cocokits/machines/date-field';
import type { TimeFieldConfig, TimeFieldGranularity, TimeFieldLabels } from '@cocokits/machines/time-field';
import type {
  SegmentedFieldBaseProps,
  SegmentedFieldChangeDetails,
  SegmentedFieldChangeReason,
  SegmentedFieldElement,
  SegmentedFieldRenderProps,
  SegmentedFieldSegmentBaseProps,
} from '../internal/segmented-field.types';

export type { FieldSegment, SegmentType, TimeFieldConfig, TimeFieldGranularity, TimeFieldLabels };

/**
 * Why the value of a Time field changed.
 *
 * @cckValue user - The user typed into a segment or stepped it with a key.
 * @cckValue form-reset - The form of the field was reset.
 */
export type TimeFieldChangeReason = SegmentedFieldChangeReason;

/** What `onValueChange` receives besides the value: the `reason` and the `event` behind the change. */
export type TimeFieldChangeDetails = SegmentedFieldChangeDetails;

/**
 * The root props that the function form of `render` receives: the native props merged with the props of the field.
 * Pass all of them, `children` and `ref` included, to one element.
 */
export type TimeFieldRenderProps = SegmentedFieldRenderProps;

/** The element that `ref` reaches, with the two methods of the Time field: `focus()` and `reset()`. */
export type TimeFieldElement = SegmentedFieldElement;

/**
 * Props of the {@link TimeField.Root}. Native `div` props pass through to the root, and `ref` reaches it. Name the
 * field with a `Label` inside a `FormField`, or with `aria-label` or `aria-labelledby`.
 *
 * @cckPart root
 */
export interface TimeFieldRootProps extends SegmentedFieldBaseProps {
  /**
   * The lowest allowed time, as a `Date`, an ISO text, or a time of day such as `'09:00'` or `'09:00:30'`. A time
   * before it is still accepted; the field is then invalid. Only the time of day counts, not the date.
   *
   * @cckSemantic time-field.min
   */
  readonly min?: Date | string | undefined;
  /**
   * The highest allowed time, as a `Date`, an ISO text, or a time of day such as `'17:00'` or `'17:00:30'`. A time
   * after it is still accepted; the field is then invalid. Only the time of day counts, not the date.
   *
   * @cckSemantic time-field.max
   */
  readonly max?: Date | string | undefined;
  /**
   * The smallest unit the field shows: the hour, the minute or the second. When not set, the config gives it, then
   * `'minute'`.
   *
   * @example
   * <TimeField.Root aria-label="Lap time" granularity="second" />
   * @cckSemantic time-field.granularity
   * @defaultValue 'minute'
   */
  readonly granularity?: TimeFieldGranularity | undefined;
  /**
   * Whether the hours run from 1 to 12 with a day period (`12`) or from 0 to 23 (`24`). When not set, the config
   * gives it, then the locale.
   *
   * @example
   * <TimeField.Root aria-label="Start" hourCycle={24} />
   * @cckSemantic time-field.hourCycle
   */
  readonly hourCycle?: 12 | 24 | undefined;
  /**
   * The texts of the field: the name of each segment, which a screen reader reads, and the text of an empty
   * segment. A text you leave out comes from the locale, then from the config, then from the defaults.
   *
   * @example
   * <TimeField.Root aria-label="Start" labels={{ hourPlaceholder: 'hh', minutePlaceholder: 'mm' }} />
   * @cckSemantic time-field.labels
   */
  readonly labels?: Partial<TimeFieldLabels> | undefined;
}

/**
 * Props of the {@link TimeField.Segment}. Native `span` props pass through to the segment, and `ref` reaches it.
 *
 * @cckPart segment
 */
export type TimeFieldSegmentProps = SegmentedFieldSegmentBaseProps;

/** A Time field part: a function component with its `displayName`. */
export interface TimeFieldPart<P> {
  (props: P): ReactElement;
  displayName: string;
}
