import { dateFieldAnatomy } from './date-field.anatomy';
import type { DateFieldLabels, DateFieldProps } from './date-field.types';
import type { EditableUnit, SegmentedFieldContext } from './segmented-field.types';

/** The units of a Date field. */
export const DATE_FIELD_UNITS: readonly EditableUnit[] = ['year', 'month', 'day'];

/**
 * The built-in texts of a Date field that do not depend on the locale. The names of the units come from the
 * locale.
 */
export const DATE_FIELD_DEFAULT_LABELS: Pick<
  DateFieldLabels,
  'yearPlaceholder' | 'monthPlaceholder' | 'dayPlaceholder' | 'empty'
> = {
  yearPlaceholder: 'yyyy',
  monthPlaceholder: 'mm',
  dayPlaceholder: 'dd',
  empty: 'Empty',
};

/**
 * The segmented field of a Date field: the engine's context with the anatomy and the units of the block.
 *
 * @param props - The author's props and the tracked facts.
 * @returns The context to give `createSegmentedFieldState`, the reducer and the view functions.
 */
export function getDateFieldContext(props: DateFieldProps): SegmentedFieldContext {
  return {
    ...props,
    labels: { ...DATE_FIELD_DEFAULT_LABELS, ...props.labels },
    anatomy: dateFieldAnatomy,
    units: DATE_FIELD_UNITS,
  };
}
