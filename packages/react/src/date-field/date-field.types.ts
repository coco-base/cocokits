import type { ReactElement } from 'react';
import type { DateFieldConfig, DateFieldLabels, FieldSegment, SegmentType } from '@cocokits/machines/date-field';
import type {
  SegmentedFieldBaseProps,
  SegmentedFieldChangeDetails,
  SegmentedFieldChangeReason,
  SegmentedFieldElement,
  SegmentedFieldRenderProps,
  SegmentedFieldSegmentBaseProps,
} from '../internal/segmented-field.types';

export type { DateFieldConfig, DateFieldLabels, FieldSegment, SegmentType };

/**
 * Why the value of a Date field changed.
 *
 * @cckValue user - The user typed into a segment or stepped it with a key.
 * @cckValue form-reset - The form of the field was reset.
 */
export type DateFieldChangeReason = SegmentedFieldChangeReason;

/** What `onValueChange` receives besides the value: the `reason` and the `event` behind the change. */
export type DateFieldChangeDetails = SegmentedFieldChangeDetails;

/**
 * The root props that the function form of `render` receives: the native props merged with the props of the field.
 * Pass all of them, `children` and `ref` included, to one element.
 */
export type DateFieldRenderProps = SegmentedFieldRenderProps;

/** The element that `ref` reaches, with the two methods of the Date field: `focus()` and `reset()`. */
export type DateFieldElement = SegmentedFieldElement;

/**
 * Props of the {@link DateField.Root}. Native `div` props pass through to the root, and `ref` reaches it. Name the
 * field with a `Label` inside a `FormField`, or with `aria-label` or `aria-labelledby`.
 *
 * @cckPart root
 */
export interface DateFieldRootProps extends SegmentedFieldBaseProps {
  /**
   * The lowest allowed date, as a `Date` or an ISO text. A date before it is still accepted; the field is then
   * invalid. Only the day counts, not the time.
   *
   * @cckSemantic date-field.min
   */
  readonly min?: Date | string | undefined;
  /**
   * The highest allowed date, as a `Date` or an ISO text. A date after it is still accepted; the field is then
   * invalid. Only the day counts, not the time.
   *
   * @cckSemantic date-field.max
   */
  readonly max?: Date | string | undefined;
  /**
   * The texts of the field: the name of each segment, which a screen reader reads, and the text of an empty
   * segment. A text you leave out comes from the locale, then from the config, then from the defaults.
   *
   * @example
   * <DateField.Root aria-label="Birthday" labels={{ yearPlaceholder: 'jjjj', monthPlaceholder: 'mm' }} />
   * @cckSemantic date-field.labels
   */
  readonly labels?: Partial<DateFieldLabels> | undefined;
}

/**
 * Props of the {@link DateField.Segment}. Native `span` props pass through to the segment, and `ref` reaches it.
 *
 * @cckPart segment
 */
export type DateFieldSegmentProps = SegmentedFieldSegmentBaseProps;

/** A Date field part: a function component with its `displayName`. */
export interface DateFieldPart<P> {
  (props: P): ReactElement;
  displayName: string;
}
