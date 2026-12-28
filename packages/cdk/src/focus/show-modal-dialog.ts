import { isShadowRoot } from '@cocokits/utils';

/** The dialogs this module opened, per document: a page cannot search the shadow roots it does not know. */
const opened = new WeakMap<Document, readonly WeakRef<HTMLDialogElement>[]>();

/**
 * The other open modal dialogs: those this module opened, and those of other code in the roots around the dialog.
 */
export function otherModals(dialog: HTMLDialogElement): Set<HTMLDialogElement> {
  const found = new Set<HTMLDialogElement>();
  const add = (other: HTMLDialogElement | undefined): void => {
    if (other && other !== dialog && other.isConnected && other.matches(':modal')) found.add(other);
  };
  opened.get(dialog.ownerDocument)?.forEach((ref) => {
    add(ref.deref());
  });
  for (let root: Node | null = dialog.getRootNode(); root; root = isShadowRoot(root) ? root.host.getRootNode() : null) {
    (root as ParentNode).querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(add);
  }
  return found;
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
 * The function leaves no attribute behind, and in other browsers it has no effect beyond `showModal()`.
 *
 * @param dialog - The dialog to open. It must be in the document and closed, as for `showModal()`.
 * @example
 * const dialog = document.querySelector<HTMLDialogElement>('#confirm')!;
 * showModalDialog(dialog);
 */
export function showModalDialog(dialog: HTMLDialogElement): void {
  dialog.showModal();
  const others = otherModals(dialog);
  opened.set(
    dialog.ownerDocument,
    [...others, dialog].map((known) => new WeakRef(known)),
  );
  others.forEach(refreshBlocked);
}
