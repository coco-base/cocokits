import { coerceDate } from '@cocokits/cdk/date';
import type { DatePickerValue } from '@cocokits/machines/date-picker';
import type { SegmentedFieldFacts } from '@cocokits/machines/date-field';
import type { CalendarView } from '../calendar';
import type { DatePickerBaseRootProps } from './date-picker-root.types';

/** What both roots read: the shared props and the value props of their kind. */
export interface DatePickerRootInput extends DatePickerBaseRootProps {
  readonly minView?: CalendarView | undefined;
  readonly modelValue?: unknown;
  readonly defaultValue?: unknown;
  readonly name?: string | undefined;
  readonly startName?: string | undefined;
  readonly endName?: string | undefined;
  readonly allowNonContiguousRanges?: boolean | undefined;
}

/** A value of a prop as the picker holds it: `Date`s and `null`; anything that is not a date is `null`. */
export function coerceValue(range: boolean, input: unknown): DatePickerValue {
  if (input === undefined || input === null) return null;
  if (!range) return coerceDate(input);
  if (typeof input !== 'object' || input instanceof Date) return null;
  const { start, end } = input as { start?: unknown; end?: unknown };
  const first = coerceDate(start);
  const last = coerceDate(end);
  return first === null || last === null ? null : { start: first, end: last };
}

/** A text that changes when the value does, so a write from outside is told from a re-render. */
export function keyOf(value: DatePickerValue): string {
  if (value === null) return '';
  if (value instanceof Date) return String(value.getTime());
  return `${String(value.start.getTime())}|${String(value.end.getTime())}`;
}

/** The facts of a field that is not rendered: nothing typed, nothing incomplete. */
export const NO_FIELD_FACTS: SegmentedFieldFacts = {
  incomplete: false,
  filled: false,
  outOfRange: false,
  hiddenInputText: '',
};
