import { focusFirst, isFocused } from '@cocokits/cdk/focus';
import { isShadowRoot } from '@cocokits/utils';
import type { DialogAutoFocus, DialogCloseOnNavigation } from './dialog.types';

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
 * Places focus in a dialog that `showModal()` has just opened. The browser's focusing steps have already run: they
 * start on an `autofocus` element, else the first focusable one in tree order. For `'first-tabbable'`, `true` and a
 * missing value the focus moves on to the first Tab stop, so a checked radio wins over the first radio of its group,
 * and the page does not scroll to it. `'dialog'` and `false` move it to the dialog: with an `autofocus` attribute on
 * the dialog the browsers do not agree, and a dialog that replaces another one does not get the focus.
 *
 * @internal
 * @param dialog - The opened `<dialog>`.
 * @param autoFocus - The `autoFocus` prop of the root.
 */
export function applyAutoFocus(dialog: HTMLDialogElement, autoFocus: DialogAutoFocus | undefined): void {
  if (autoFocus === 'dialog' || autoFocus === false) {
    forceFocus(dialog);
    return;
  }
  if (typeof autoFocus !== 'string' || autoFocus === 'first-tabbable') {
    focusFirst(dialog);
    return;
  }
  const selector = autoFocus === 'first-heading' ? 'h1, h2, h3, h4, h5, h6, [role="heading"]' : autoFocus;
  const target = dialog.querySelector<HTMLElement>(selector);
  if (target) forceFocus(target);
  else focusFirst(dialog);
}

/**
 * Prepares the search for the selector of `restoreFocus`: in the shadow roots around the opener, from the closest out,
 * then in the document. Call it when the dialog opens, because the opener can be gone when it closes.
 *
 * @internal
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
 * Listens for a change of the location while a dialog is open.
 *
 * @internal
 * @param mode - The `closeOnNavigation` prop of the root.
 * @param onNavigate - Called for each change.
 * @returns The function that stops listening; a no-op when the mode is `false`.
 */
export function watchNavigation(mode: DialogCloseOnNavigation | undefined, onNavigate: () => void): () => void {
  if (mode === false || typeof window === 'undefined') return () => undefined;
  const targets: [EventTarget, string][] = [
    [window, 'popstate'],
    [window, 'hashchange'],
  ];
  const navigation = (window as { navigation?: EventTarget }).navigation;
  if (mode === 'url-change' && navigation) targets.push([navigation, 'currententrychange']);
  for (const [target, name] of targets) target.addEventListener(name, onNavigate);
  return () => {
    for (const [target, name] of targets) target.removeEventListener(name, onNavigate);
  };
}
