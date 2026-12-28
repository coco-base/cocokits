import { coerceDate } from '@cocokits/cdk/date';
import { isFocused } from '@cocokits/cdk/focus';
import {
  segmentedFieldReducer,
  type SegmentedFieldContext,
  type SegmentedFieldState,
} from '@cocokits/machines/date-field';

/** Whether two values are the same time, or are both empty. */
export const sameTime = (a: Date | null, b: Date | null): boolean => a?.getTime() === b?.getTime();

const TIME_OF_DAY = /^\d{2}:\d{2}(?::\d{2})?$/;

/**
 * A limit as a `Date`: a `Date`, an ISO text, or a time of day `'HH:mm[:ss]'` (on a fixed day; the Time field
 * compares the time only).
 */
export function asBound(value: unknown): Date | undefined {
  const date = coerceDate(value);
  if (date !== null || typeof value !== 'string') return date ?? undefined;
  if (!TIME_OF_DAY.test(value)) return undefined;
  const [hour = 0, minute = 0, second = 0] = value.split(':').map(Number);
  return new Date(1970, 0, 1, hour, minute, second);
}

/**
 * Whether the segment takes the text of a `beforeinput`. The browser never writes it itself. WebKit leaves the caret in
 * a segment that has lost the focus, and sends the next text there.
 */
export function takesInput(event: InputEvent): boolean {
  if (event.isComposing) return false;
  event.preventDefault();
  return isFocused(event.currentTarget as Element);
}

/** The state that shows a value, without what was half-typed. It reports nothing. */
export function toSyncedState(
  state: SegmentedFieldState,
  value: Date | null,
  context: SegmentedFieldContext,
): SegmentedFieldState {
  return segmentedFieldReducer(state, { type: 'VALUE.SYNC', value }, context).state;
}

/** The state that the parts show. The engine counts a focused segment as focus of the field, so a field that shows no focus leaves it out. */
export function toShownState(state: SegmentedFieldState, isFocused: boolean | undefined): SegmentedFieldState {
  return isFocused || state.focused === null ? state : { ...state, focused: null };
}

/**
 * Warns in development mode that a field has no accessible name.
 *
 * @param name - The class of the block.
 * @param inField - Whether the field is in a Form field.
 */
export function warnWithoutName(name: string, inField: boolean): void {
  if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
  const fix = inField
    ? 'Add a <label cckLabel> with text to the FormField, or an aria-label or an aria-labelledby that points to an element with text.'
    : 'Add an aria-label or an aria-labelledby that points to an element with text.';
  console.warn(`CocoKits: a ${name} has no accessible name. ${fix}`);
}
