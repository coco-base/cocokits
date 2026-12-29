import type { Renderer2 } from '@angular/core';
import { focusedElement, focusFirst, isFocused, scheduleFocus } from '@cocokits/cdk/focus';
import { isShadowRoot } from '@cocokits/utils';
import type { CckDialogAutoFocus, CckDialogRestoreFocus } from './dialog-config';

/** The focused element of the document, also in the closed shadow roots around the known nodes, else its body. */
export function deepActiveOrBody(doc: Document, known: readonly (Node | null | undefined)[]): HTMLElement {
  const active = focusedElement(doc, known);
  return active instanceof HTMLElement && active !== doc.documentElement ? active : doc.body;
}

/**
 * Focuses an element that may not be focusable: it gets `tabindex="-1"` until it loses focus.
 *
 * @param element - The element to focus.
 * @param renderer - Sets the attribute and listens for the blur.
 */
function forceFocus(element: HTMLElement, renderer: Renderer2): void {
  element.focus();
  if (isFocused(element)) return;
  renderer.setAttribute(element, 'tabindex', '-1');
  const stop = renderer.listen(element, 'blur', () => {
    // The window went to the background: the element keeps the focus.
    if (isFocused(element)) return;
    stop();
    renderer.removeAttribute(element, 'tabindex');
  });
  element.focus();
}

/**
 * Places focus in a dialog that `showModal()` has just opened. The native focusing steps have already run.
 * `'dialog'` and `false` move the focus to the dialog: with an `autofocus` attribute on the dialog the browsers do
 * not agree, and a dialog that replaces another one does not get the focus. `undefined` leaves focus where the
 * native steps put it.
 * `'first-tabbable'` and `true` move it on to the first Tab stop, and look again in the next frame, once the controls
 * have their state, so a checked radio wins over the first radio of its group. The page does not scroll to it.
 *
 * @param dialog - The opened `<dialog>`.
 * @param autoFocus - The config value.
 * @param renderer - Sets attributes and listens for events.
 */
export function applyAutoFocus(
  dialog: HTMLDialogElement,
  autoFocus: CckDialogAutoFocus | undefined,
  renderer: Renderer2,
): void {
  if (autoFocus === undefined) return;
  if (autoFocus === false || autoFocus === 'dialog') {
    forceFocus(dialog, renderer);
    return;
  }
  if (autoFocus === true || autoFocus === 'first-tabbable') {
    focusFirst(dialog);
    // The controls of the content may not have their state yet (a radio its group's value): look again a frame
    // later, while the focus is still where it was put now. When that element has left the document since, it was in
    // the dialog that this one replaces, which blocked this one until now.
    const placed = focusedElement(dialog.ownerDocument, [dialog]);
    scheduleFocus(dialog.ownerDocument, () => {
      const still = focusedElement(dialog.ownerDocument, [dialog]) === placed || placed?.isConnected === false;
      if (dialog.isConnected && dialog.open && still) focusFirst(dialog);
    });
    return;
  }
  const selector = autoFocus === 'first-heading' ? 'h1, h2, h3, h4, h5, h6, [role="heading"]' : autoFocus;
  const target = dialog.querySelector<HTMLElement>(selector);
  if (target) forceFocus(target, renderer);
  else focusFirst(dialog);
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
function searchFrom(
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
 * Where the focus goes back to, from the `restoreFocus` option.
 *
 * @param restore - The option: `true` for the opener, a selector or an element, or `false` for nowhere.
 * @param doc - The document of the dialog.
 * @param opener - The trigger or the opener of the dialog. A selector searches the roots around it first.
 * @param place - The place of the dialog in the page.
 * @returns `'opener'`, a function that finds the element, or `null` for nowhere.
 */
export function restoreTarget(
  restore: CckDialogRestoreFocus | undefined,
  doc: Document,
  opener: Node | null,
  place: Node,
): 'opener' | (() => HTMLElement | null) | null {
  if (restore === true) return 'opener';
  if (typeof restore === 'string') {
    const find = searchFrom(doc, opener, place);
    return () => find(restore);
  }
  return restore instanceof HTMLElement ? () => restore : null;
}
