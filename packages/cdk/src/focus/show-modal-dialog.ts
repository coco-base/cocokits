import { containsDeep } from '@cocokits/utils';
import { deepActiveElement } from '../deep-active-element';
import { modalsAbove, openModals, rememberModal } from '../modal-dialog';
import { rememberDialogTrigger } from '../overlay-triggers';
import { closeNativeDialog } from './frame-focus';

/** Options of {@link showModalDialog}. */
export interface ShowModalDialogOptions {
  /**
   * Whether the dialog goes back to the place it had, below the dialogs that opened after it. Set it to show a dialog
   * again after a close that was refused.
   * @defaultValue false
   * @internal
   */
  readonly keepOrder?: boolean | undefined;
}

/**
 * Makes the browser compute again whether an open modal dialog is blocked. WebKit skips it when a newer modal dialog
 * opens, and a change of `inert` always triggers it. Nothing is painted or announced between the two calls, and a
 * dialog that is `inert` already is blocked.
 */
function refreshBlocked(dialog: HTMLDialogElement): void {
  if (dialog.hasAttribute('inert')) return;
  dialog.setAttribute('inert', '');
  dialog.removeAttribute('inert');
}

const FOCUS_EVENTS = ['focus', 'focusin', 'blur', 'focusout'] as const;

const stopEvent = (event: Event): void => {
  event.stopImmediatePropagation();
};

/** Keeps the one `close` event of a dialog that is shown again at once away from the page. */
function swallowClose(dialog: HTMLDialogElement): void {
  // The event does not leave a shadow tree, and it reaches only the dialog when that left the document.
  const targets = [dialog.ownerDocument.defaultView, dialog.getRootNode(), dialog];
  const onClose = (event: Event): void => {
    if (event.composedPath()[0] !== dialog) return;
    event.stopImmediatePropagation();
    targets.forEach((target) => target?.removeEventListener('close', onClose, true));
  };
  targets.forEach((target) => target?.addEventListener('close', onClose, true));
}

/** Puts one dialog on top without moving it in the document, with the popovers that are open in it. */
function putOnTop(dialog: HTMLDialogElement): void {
  const popovers = [...dialog.querySelectorAll<HTMLElement>('[popover]')].filter((popover) =>
    popover.matches(':popover-open'),
  );
  if (dialog.open) {
    swallowClose(dialog);
    closeNativeDialog(dialog);
  }
  dialog.showModal();
  popovers.forEach((popover) => {
    popover.hidePopover();
    popover.showPopover();
  });
}

/**
 * Shows modal dialogs again on top, in the given order. They stay where they are in the document: a move would load an
 * iframe again and lose scroll positions. The page sees no `close` and no focus event, and the focus stays where it was.
 */
function showOnTop(dialogs: readonly HTMLDialogElement[]): void {
  const doc = dialogs[0]?.ownerDocument;
  if (!doc) return;
  const active = deepActiveElement(doc) as HTMLElement | null;
  const view = doc.defaultView;
  // An overlay that closes when the focus leaves it must not see the focus move through the dialogs.
  FOCUS_EVENTS.forEach((name) => view?.addEventListener(name, stopEvent, true));
  try {
    dialogs.forEach(putOnTop);
    openModals(doc).slice(0, -1).forEach(refreshBlocked);
    if (dialogs.some((dialog) => containsDeep(dialog, active))) active?.focus({ preventScroll: true });
  } finally {
    FOCUS_EVENTS.forEach((name) => view?.removeEventListener(name, stopEvent, true));
  }
}

/** The fullscreen element, looking through open shadow roots: the document names only the host of a shadow tree. */
function deepFullscreenElement(doc: Document): Element | null {
  let element = doc.fullscreenElement;
  while (element?.shadowRoot?.fullscreenElement) element = element.shadowRoot.fullscreenElement;
  return element;
}

/** The documents that are followed. One listener stays for each document: it does nothing while no dialog is open. */
const followed = new WeakSet<Document>();

/**
 * Shows the open modal dialogs again when an element goes fullscreen, because a browser may draw it over them. The
 * dialog that holds the element, and the dialogs below that one, stay as they are.
 */
function followFullscreen(doc: Document): void {
  if (followed.has(doc)) return;
  followed.add(doc);
  let last = deepFullscreenElement(doc);
  const onChange = (): void => {
    const fullscreen = deepFullscreenElement(doc);
    // Older Safari fires both events for one change.
    if (fullscreen && fullscreen !== last) {
      const dialogs = openModals(fullscreen);
      showOnTop(dialogs.slice(dialogs.findLastIndex((dialog) => containsDeep(dialog, fullscreen)) + 1));
    }
    last = fullscreen;
  };
  // Capture: before the overlay hosts move into the fullscreen element, so they are drawn above the dialogs.
  for (const name of ['fullscreenchange', 'webkitfullscreenchange']) doc.addEventListener(name, onChange, true);
}

/**
 * Opens a `<dialog>` with `showModal()` and makes sure that the modal dialogs below it are blocked. Use it instead of
 * `showModal()` when a dialog can open from another one.
 *
 * @remarks
 * The browser blocks everything outside the newest modal dialog. WebKit (Safari) keeps the modal dialog that was open
 * before usable: Tab and `focus()` still reach its controls, although it is behind the new one. This function corrects it.
 *
 * It knows every dialog it opened, and it finds the other open modal dialogs in the document and in the shadow roots
 * around the dialog. A dialog that other code opened in another shadow root is not found.
 *
 * When an element goes fullscreen, a browser may draw it over the open modal dialogs. They are then shown again on top,
 * in their order and without an event. The dialog that holds the element stays below it.
 *
 * The function leaves no attribute behind.
 *
 * @param dialog - The dialog to open. It must be in the document and closed, as for `showModal()`.
 * @param options - The place of the dialog among the open ones.
 * @example
 * const dialog = document.querySelector<HTMLDialogElement>('#confirm')!;
 * showModalDialog(dialog);
 */
export function showModalDialog(dialog: HTMLDialogElement, options: ShowModalDialogOptions = {}): void {
  rememberDialogTrigger(dialog);
  followFullscreen(dialog.ownerDocument);
  const above = options.keepOrder ? modalsAbove(dialog) : [];
  if (above.length > 0) {
    showOnTop([dialog, ...above]);
    return;
  }
  dialog.showModal();
  rememberModal(dialog);
  openModals(dialog).slice(0, -1).forEach(refreshBlocked);
}
