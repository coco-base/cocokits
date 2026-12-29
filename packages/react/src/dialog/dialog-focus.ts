import { focusFirst, isFocused, type FocusReturn } from '@cocokits/cdk/focus';
import { isShadowRoot } from '@cocokits/utils';
import type { DialogAutoFocus, DialogRestoreFocus } from './dialog.types';

const HEADING = 'h1, h2, h3, h4, h5, h6, [role="heading"]';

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
  if (autoFocus === undefined || autoFocus === true || autoFocus === 'first-tabbable') {
    focusFirst(dialog);
    return;
  }
  if (autoFocus === false || autoFocus === 'dialog') {
    forceFocus(dialog);
    return;
  }
  const target = dialog.querySelector<HTMLElement>(autoFocus === 'first-heading' ? HEADING : autoFocus);
  if (target) forceFocus(target);
}

/**
 * Prepares the search for the selector of `restoreFocus`: in the shadow roots around the opener, from the closest out,
 * then in the document. Call it when the dialog opens, because the opener can be gone when it closes.
 *
 * @param doc - The document of the dialog.
 * @param opener - The trigger, else the element that had the focus as the dialog opened.
 * @param place - A node next to the dialog. It takes the place of the opener when nothing had the focus.
 * @returns A function that finds the first element that matches a selector.
 */
export function searchFrom(
  doc: Document,
  opener: Node | null | undefined,
  place: Node | null | undefined,
): (selector: string) => HTMLElement | null {
  const roots: ParentNode[] = [];
  let root = (opener && opener !== doc.body ? opener : place)?.getRootNode() ?? null;
  while (isShadowRoot(root)) {
    roots.push(root);
    root = root.host.getRootNode();
  }
  roots.push(doc);
  return (selector) => {
    for (const scope of roots) {
      const found = scope.querySelector<HTMLElement>(selector);
      if (found?.isConnected) return found;
    }
    return null;
  };
}

/**
 * Moves the focus when the dialog has closed: back to where it was (`true`), nowhere (`false`), to the first element
 * a selector matches or to an element.
 *
 * @param restoreFocus - The `restoreFocus` prop.
 * @param focusReturn - The captured return point of the dialog, `null` when there is none.
 * @param find - Finds the element of a selector, from {@link searchFrom}.
 */
export function restoreFocusTo(
  restoreFocus: DialogRestoreFocus,
  focusReturn: FocusReturn | null,
  find: ((selector: string) => HTMLElement | null) | null,
): void {
  if (restoreFocus === true) focusReturn?.restore();
  else if (restoreFocus === false) return;
  else if (typeof restoreFocus === 'string') focusReturn?.restore(find?.(restoreFocus) ?? null);
  else focusReturn?.restore(restoreFocus);
}
