import { coerceDate } from '@cocokits/cdk/date';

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
