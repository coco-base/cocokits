import { resolveHourCycle, type EditableUnit, type SegmentedFieldContext } from '../date-field';
import { timeFieldAnatomy } from './time-field.anatomy';
import type { TimeFieldGranularity, TimeFieldLabels, TimeFieldProps } from './time-field.types';

/**
 * The built-in texts of a Time field that do not depend on the locale. The names of the units and the empty day
 * period come from the locale.
 */
export const TIME_FIELD_DEFAULT_LABELS: Pick<
  TimeFieldLabels,
  'hourPlaceholder' | 'minutePlaceholder' | 'secondPlaceholder' | 'empty'
> = {
  hourPlaceholder: '––',
  minutePlaceholder: '––',
  secondPlaceholder: '––',
  empty: 'Empty',
};

/**
 * The units a Time field shows: the hour, the minute and second the granularity asks for, and the day period when
 * the hour cycle is 12.
 *
 * @param locale - A BCP 47 tag.
 * @param granularity - The smallest unit. @defaultValue 'minute'
 * @param hourCycle - 12 or 24; leave it out for the locale's.
 * @returns The units.
 */
export function getTimeFieldUnits(
  locale: string,
  granularity: TimeFieldGranularity = 'minute',
  hourCycle?: 12 | 24,
): readonly EditableUnit[] {
  const units: EditableUnit[] = ['hour'];
  if (granularity !== 'hour') units.push('minute');
  if (granularity === 'second') units.push('second');
  if (resolveHourCycle({ locale, hourCycle }) === 12) units.push('dayPeriod');
  return units;
}

/**
 * The segmented field of a Time field: the engine's context with the anatomy and the units of the block.
 *
 * @param props - The author's props and the tracked facts.
 * @returns The context to give `createSegmentedFieldState`, the reducer and the view functions.
 */
export function getTimeFieldContext(props: TimeFieldProps): SegmentedFieldContext {
  const { granularity, ...rest } = props;
  return {
    ...rest,
    labels: { ...TIME_FIELD_DEFAULT_LABELS, ...props.labels },
    anatomy: timeFieldAnatomy,
    units: getTimeFieldUnits(props.locale, granularity, props.hourCycle),
  };
}
