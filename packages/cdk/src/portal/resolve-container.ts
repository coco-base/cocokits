import { composedParent, isShadowRoot } from '@cocokits/utils';
import { closestModalDialog, openModals } from '../modal-dialog';

/** Where an overlay host goes: an element, or the shadow root of a trigger that is inside a shadow tree. */
export type OverlayContainer = Element | ShadowRoot;

/**
 * The kind of a dialog, which has container rules of its own.
 *
 * @internal
 */
export type OverlayDialog = 'modal' | 'non-modal';

/**
 * The shadow root of the element, or the `<body>` when it is in none. A shadow root that left the document does not
 * count: an overlay in it would not show.
 */
function rootOf(element: Element): OverlayContainer {
  const root = element.getRootNode();
  return isShadowRoot(root) && root.isConnected ? root : element.ownerDocument.body;
}

/** The root outside every `<dialog>` around the trigger, open or not: such a dialog can close or be hidden. */
function outsideDialogs(trigger: Element): OverlayContainer {
  let outermost = trigger;
  for (let node: Node | null = trigger; node; node = composedParent(node)) {
    if (node.nodeType === 1 && (node as Element).localName === 'dialog') outermost = node as Element;
  }
  return rootOf(outermost);
}

/**
 * The modal dialog that a dialog without `modal` stands in: outside it, it would be inert. It is the closest one around
 * the trigger, else the newest one. One that is closing would take it along.
 */
function stayingModal(trigger: Element): HTMLDialogElement | undefined {
  const staying = openModals(trigger).filter((dialog) => dialog.dataset['state'] !== 'closed');
  for (let node: Node | null = trigger; node; node = composedParent(node)) {
    const around = staying.find((dialog) => dialog === node);
    if (around) return around;
  }
  return staying.at(-1);
}

/**
 * Chooses the element or shadow root that should hold an overlay for a trigger. It only reads the page.
 *
 * @remarks
 * The choice follows this order. First comes the fullscreen element of the document, whatever the trigger is. Only an
 * overlay inside it is drawn above it. Second comes the closest open modal `<dialog>` that contains the trigger.
 * Everything outside a modal dialog is inert, so the overlay must be inside it.
 *
 * Third comes the shadow root of the trigger, when the trigger is inside a shadow tree. Last comes the `<body>` of the
 * document of the trigger. A shadow root that left the document counts as the `<body>`.
 *
 * There is one known limit. When an open modal dialog that holds the trigger is inside the fullscreen element,
 * the overlay goes into the fullscreen element, outside the dialog. The dialog then makes it inert, so it is
 * visible but takes no clicks or focus.
 *
 * @param trigger - The element the overlay belongs to.
 * @param dialog - Set for a dialog. A `'modal'` one goes outside every `<dialog>` around the trigger, so it stays when
 *   that one closes; the browser puts it on top. A `'non-modal'` one skips a modal dialog that is closing.
 * @returns The container to append the overlay to.
 * @example
 * const trigger = document.querySelector<HTMLElement>('#trigger')!;
 * const container = resolveOverlayContainer(trigger);
 * container.append(document.createElement('div'));
 */
export function resolveOverlayContainer(trigger: Element, dialog?: OverlayDialog): OverlayContainer {
  if (dialog === 'modal') return outsideDialogs(trigger);
  const doc = trigger.ownerDocument;
  if (doc.fullscreenElement) return doc.fullscreenElement;
  if (dialog === 'non-modal') return stayingModal(trigger) ?? outsideDialogs(trigger);
  return closestModalDialog(trigger) ?? rootOf(trigger);
}
