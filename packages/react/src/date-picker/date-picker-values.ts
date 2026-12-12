import { coerceDate } from '@cocokits/cdk/date';
import type { SegmentedFieldFacts } from '@cocokits/machines/date-field';
import type { DatePickerValue } from '@cocokits/machines/date-picker';
import type { Ref } from 'react';
import type { CalendarView } from '../calendar';
import type { FieldSegment } from '../internal/segmented-field.types';
import type { DatePickerBaseRootProps, DatePickerChangeDetails } from './date-picker-root.types';

/** What both roots read: the shared props and the value props of their kind. */
export interface DatePickerRootInput extends Omit<DatePickerBaseRootProps, 'ref'> {
  readonly ref?: Ref<HTMLElement> | undefined;
  /** The Date picker only; the range root has no such prop. */
  readonly minView?: CalendarView | undefined;
  readonly value?: unknown;
  readonly defaultValue?: unknown;
  readonly onValueChange?: ((value: DatePickerValue, details: DatePickerChangeDetails) => void) | undefined;
  readonly name?: string | undefined;
  readonly startName?: string | undefined;
  readonly endName?: string | undefined;
  readonly allowsNonContiguousRanges?: boolean | undefined;
}

/** A value of a prop as the picker holds it: `Date`s and `null`; `undefined` stays `undefined` (uncontrolled). */
export function coerceValue(range: boolean, input: unknown): DatePickerValue | undefined {
  if (input === undefined) return undefined;
  if (input === null) return null;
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

/** The facts of one field that the picker reads: whether some segments have a number and some do not. */
export function factsOf(segments: readonly FieldSegment[]): SegmentedFieldFacts {
  const editable = segments.filter((segment) => segment.isEditable);
  const filled = editable.filter((segment) => !segment.isPlaceholder).length;
  return {
    incomplete: filled > 0 && filled < editable.length,
    filled: filled === editable.length && editable.length > 0,
    outOfRange: false,
    hiddenInputText: '',
  };
}
