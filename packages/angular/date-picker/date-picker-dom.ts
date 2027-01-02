import { datePickerAnatomy, type DatePickerPosition, type DatePickerRootProps } from '@cocokits/machines/date-picker';

/** Whether a node is in an editable segment. */
export function isSegment(node: EventTarget | null): boolean {
  return node instanceof Element && node.closest('[role="spinbutton"]') !== null;
}

/**
 * Focuses the first or the last editable segment of a field.
 *
 * @param root - The picker element.
 * @param position - The field of a range picker; `undefined` for the one field of a Date picker.
 * @param which - The segment.
 */
export function focusFieldSegment(
  root: HTMLElement,
  position: DatePickerPosition | undefined,
  which: 'first' | 'last',
): void {
  const field = root.querySelector<HTMLElement>(
    position ? `[data-position="${position}"]` : `.${datePickerAnatomy.classes.field}`,
  );
  const segments = Array.from(field?.querySelectorAll<HTMLElement>('[role="spinbutton"]') ?? []);
  segments.at(which === 'first' ? 0 : -1)?.focus();
}

/**
 * Warns in development mode when a picker has no accessible name.
 *
 * @param root - The props of the root.
 * @param inField - Whether the picker is in a Form field.
 */
export function warnWithoutName(root: DatePickerRootProps, inField: boolean): void {
  if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
  if (root['aria-label'] || root['aria-labelledby']) return;
  const fix = inField
    ? 'Add a <label cckLabel> with text to the form field, or an aria-label or an aria-labelledby that points to an element with text.'
    : 'Add an aria-label or an aria-labelledby that points to an element with text.';
  console.warn(`CocoKits: a ${datePickerAnatomy.classes.root} has no accessible name. ${fix}`);
}
