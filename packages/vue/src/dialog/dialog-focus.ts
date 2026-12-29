import { focusFirst, isFocused } from '@cocokits/cdk/focus';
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
 * The element that gets the focus on close, when it is not the opener.
 *
 * @internal
 * @param restoreFocus - The `restoreFocus` prop of the root.
 * @param doc - The document of the dialog.
 * @returns The element, or `null` when the selector matches nothing.
 */
export function restoreTarget(restoreFocus: string | HTMLElement, doc: Document): HTMLElement | null {
  return typeof restoreFocus === 'string' ? doc.querySelector<HTMLElement>(restoreFocus) : restoreFocus;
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
