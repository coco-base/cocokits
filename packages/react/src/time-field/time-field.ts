import { TimeFieldRoot } from './time-field-root';
import { TimeFieldSegment } from './time-field-segment';
import type { TimeFieldPart, TimeFieldRootProps, TimeFieldSegmentProps } from './time-field.types';

/** The shape of the {@link TimeField} namespace. */
interface TimeFieldNamespace {
  readonly Root: TimeFieldPart<TimeFieldRootProps>;
  readonly Segment: TimeFieldPart<TimeFieldSegmentProps>;
}

/**
 * The Date field parts as a namespace: `TimeField.Root` and `TimeField.Segment`. A field for typing a date one unit
 * at a time.
 */
export const TimeField: TimeFieldNamespace = {
  Root: TimeFieldRoot,
  Segment: TimeFieldSegment,
};
