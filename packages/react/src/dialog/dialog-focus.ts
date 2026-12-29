import { focusFirst, isFocused, moveFocusInFrame, type FocusReturn } from '@cocokits/cdk/focus';
import type { DialogAutoFocus, DialogRestoreFocus } from './dialog.types';

/** Focuses an element that may not be focusable: it gets `tabindex="-1"` until it loses focus. */
function forceFocus(element: HTMLElement): void {
  element.focus();
  if (isFocused(element)) return;
  element.setAttribute('tabindex', '-1');
  const onBlur = (): void => {
    // The window went to the background: the element keeps the focus.
    if (isFocused(element)) return;
    element.removeEventListener('blur', onBlur);
    element.removeAttribute('tabindex');
  };
  element.addEventListener('blur', onBlur);
  element.focus();
}

/**
 * Places the focus in a dialog that `showModal()` has just opened. The native focusing steps have run: they focus
 * the first element with `autofocus`, else the first control in tree order, else the dialog. For `'first-tabbable'`,
 * `true` and `undefined` the focus moves on to the first Tab stop, so a checked radio wins over the first radio of
 * its group, and the page does not scroll to it.
 *
 * @param dialog - The opened `<dialog>`.
 * @param autoFocus - The `autoFocus` prop.
 */
export function applyAutoFocus(dialog: HTMLDialogElement, autoFocus: DialogAutoFocus | undefined): void {
  let target: HTMLElement | null = null;
  if (autoFocus === false || autoFocus === 'dialog') target = dialog;
  else if (typeof autoFocus === 'string' && autoFocus !== 'first-tabbable') {
    target = dialog.querySelector<HTMLElement>(
      autoFocus === 'first-heading' ? 'h1, h2, h3, h4, h5, h6, [role=heading]' : autoFocus,
    );
  }
  if (target) forceFocus(target);
  else focusFirst(dialog);
}

/**
 * Moves the focus when the dialog has closed: back to where it was (`true`), nowhere (`false`), to the first element
 * a selector matches or to an element.
 *
 * @param doc - The document of the dialog.
 * @param restoreFocus - The `restoreFocus` prop.
 * @param focusReturn - The captured return point of the dialog, `null` when there is none.
 */
export function restoreFocusTo(doc: Document, restoreFocus: DialogRestoreFocus, focusReturn: FocusReturn | null): void {
  if (restoreFocus === true) focusReturn?.restore();
  else if (restoreFocus !== false) {
    moveFocusInFrame(typeof restoreFocus === 'string' ? doc.querySelector<HTMLElement>(restoreFocus) : restoreFocus);
  }
}
