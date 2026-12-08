import { DateFieldRoot } from './date-field-root';
import { DateFieldSegment } from './date-field-segment';
import type { DateFieldPart, DateFieldRootProps, DateFieldSegmentProps } from './date-field.types';

/** The shape of the {@link DateField} namespace. */
interface DateFieldNamespace {
  readonly Root: DateFieldPart<DateFieldRootProps>;
  readonly Segment: DateFieldPart<DateFieldSegmentProps>;
}

/**
 * The Date field parts as a namespace: `DateField.Root` and `DateField.Segment`. A field for typing a date one unit
 * at a time.
 */
export const DateField: DateFieldNamespace = {
  Root: DateFieldRoot,
  Segment: DateFieldSegment,
};
