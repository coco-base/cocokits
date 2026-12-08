import type { DateRange } from '@cocokits/cdk/date';
import type { SegmentedFieldEdge } from '../date-field';
import type { DatePickerPosition, DatePickerValue, RangeDraft, RangeJoin } from './date-picker.types';

const copy = (date: Date | null): Date | null => (date === null ? null : new Date(date.getTime()));

/**
 * The draft of a range picker from its value: the two sides of the value, or both `null`.
 *
 * @param value - The value of the picker. A single `Date` is not a range and gives an empty draft.
 * @returns The draft.
 */
export function createRangeDraft(value: DatePickerValue): RangeDraft {
  if (value === null || value instanceof Date) return { start: null, end: null };
  return { start: copy(value.start), end: copy(value.end) };
}

/**
 * Joins one side that reported with the other side of the draft. Both sides set give the range as typed; both
 * empty give `null` while the value is not `null`; anything else gives nothing. Pure.
 *
 * @param draft - What the two fields reported last.
 * @param position - The side that just reported.
 * @param date - What it reported: a date, or `null` once every segment of it is empty.
 * @param value - The value of the picker now.
 * @returns The next draft, and the value to report, if any.
 */
export function joinRangeDraft(
  draft: RangeDraft,
  position: DatePickerPosition,
  date: Date | null,
  value: DatePickerValue,
): RangeJoin {
  const next: RangeDraft = { ...draft, [position]: copy(date) };
  if (next.start !== null && next.end !== null) {
    const range: DateRange = { start: new Date(next.start.getTime()), end: new Date(next.end.getTime()) };
    return { draft: next, emit: { value: range } };
  }
  if (next.start === null && next.end === null && value !== null) return { draft: next, emit: { value: null } };
  return { draft: next };
}

/** The segment of a field that takes focus: the first or the last editable one. */
export interface EdgeFocus {
  /** The field that takes focus. */
  readonly position: DatePickerPosition;
  /** Its first or its last editable segment. */
  readonly segment: 'first' | 'last';
}

/**
 * Where focus goes when a field's engine says focus stayed at its edge. Only the inner edges of a range picker
 * lead on: after the last segment of the start field and before the first of the end field.
 *
 * @param position - The field that reported the edge, or `undefined` for a Date picker.
 * @param edge - The edge the engine reported.
 * @returns The segment to focus, or `undefined` when focus stays.
 */
export function getEdgeFocus(
  position: DatePickerPosition | undefined,
  edge: SegmentedFieldEdge,
): EdgeFocus | undefined {
  if (position === 'start' && edge === 'after-last') return { position: 'end', segment: 'first' };
  if (position === 'end' && edge === 'before-first') return { position: 'start', segment: 'last' };
  return undefined;
}
