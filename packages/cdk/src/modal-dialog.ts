import { composedParent, isShadowRoot } from '@cocokits/utils';

/**
 * The closest open modal `<dialog>` that holds `element`, shadow roots crossed; `null` when none does.
 * Anything outside a modal dialog is inert, so what must stay usable (a host, a focus scope) stays inside it.
 *
 * @param element - The element to start from.
 * @returns The dialog, or `null`.
 */
export function closestModalDialog(element: Element): HTMLDialogElement | null {
  for (let current: Node | null = element; current; current = composedParent(current)) {
    if (
      current.nodeType === 1 &&
      (current as Element).localName === 'dialog' &&
      (current as Element).matches(':modal')
    ) {
      return current as HTMLDialogElement;
    }
  }
  return null;
}

/**
 * The dialogs that were opened as modal, per document and in the order of opening. A page cannot search the shadow
 * roots it does not know, and the platform does not tell the order. A closed dialog keeps its place while it is in the
 * document, because a refused close shows it again there.
 */
const opened = new WeakMap<Document, readonly WeakRef<HTMLDialogElement>[]>();

function openedIn(doc: Document): HTMLDialogElement[] {
  return (opened.get(doc) ?? [])
    .map((ref) => ref.deref())
    .filter((dialog): dialog is HTMLDialogElement => dialog?.isConnected === true);
}

/**
 * The open modal dialogs, the lowest one first: those of {@link rememberModal}, then those of other code in the
 * document and in the shadow roots around `node`. A dialog of other code that is not remembered yet opened later.
 */
export function openModals(node: Document | Element): HTMLDialogElement[] {
  const doc = node.ownerDocument ?? node;
  const found = new Set(openedIn(doc));
  // The document also for a node that left it.
  const roots = new Set<Node>();
  for (let root: Node = node.getRootNode(); isShadowRoot(root); root = root.host.getRootNode()) roots.add(root);
  for (const root of roots.add(doc)) {
    (root as ParentNode).querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((dialog) => found.add(dialog));
  }
  return [...found].filter((dialog) => dialog.isConnected && dialog.matches(':modal'));
}

/** Notes that the dialog opened now, above every other open modal dialog. */
export function rememberModal(dialog: HTMLDialogElement): void {
  const doc = dialog.ownerDocument;
  const order = new Set([...openedIn(doc), ...openModals(dialog)]);
  order.delete(dialog);
  opened.set(
    doc,
    [...order, dialog].map((known) => new WeakRef(known)),
  );
}

/** The remembered dialogs that opened after this one and are still open, the lowest one first. */
export function modalsAbove(dialog: HTMLDialogElement): HTMLDialogElement[] {
  const order = openedIn(dialog.ownerDocument);
  const at = order.indexOf(dialog);
  if (at < 0) return [];
  const below = new Set(order.slice(0, at + 1));
  return openModals(dialog).filter((other) => !below.has(other));
}
