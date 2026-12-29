import { focusedElement } from '../deep-active-element';
import { openModals } from '../modal-dialog';
import { scheduleFocus } from './schedule-focus';

/** The moves that wait until the focus comes back to the frame: one for each document. */
const waiting = new WeakMap<Document, () => void>();

/**
 * Whether the focus of the user may be in the page around the frame of this document. It is not when the document has
 * the focus, and not when the whole window is in the background while every page around names the frame as its active
 * element: the user then finds the focus in the frame on coming back.
 * A page of another origin cannot be read, so without the focus the answer there is `true`.
 */
function mayBeAround(doc: Document): boolean {
  let view: Window | null = doc.defaultView;
  if (!view || doc.hasFocus()) return false;
  while (view.parent !== view) {
    const frame: Window = view;
    view = view.parent;
    try {
      const outer = view.document;
      // Firefox keeps the frame as the active element after a press on a button of the page, so ask for the focus too.
      const active = focusedElement(outer, [frame.frameElement]) as HTMLIFrameElement | null;
      if (outer.hasFocus() || active?.contentWindow !== frame) return true;
    } catch {
      return true;
    }
  }
  return false;
}

/** Drops the move that waits in this document: an overlay opens there and places the focus itself. */
export function dropWaitingMove(doc: Document): void {
  waiting.get(doc)?.();
}

/** Runs the move once the frame gets the focus and no element of it was focused or pressed. */
function waitForFocus(doc: Document, view: Window, move: () => void, known: readonly (Node | null)[]): void {
  const before = focusedElement(doc, known);
  let cancelFrame: (() => void) | undefined;
  const stop = (): void => {
    view.removeEventListener('focus', onFocus, true);
    doc.removeEventListener('pointerdown', stop, true);
    cancelFrame?.();
    waiting.delete(doc);
  };
  // A frame later: a Tab into the frame focuses its element right after this event.
  const onFocus = (): void => {
    cancelFrame?.();
    cancelFrame = scheduleFocus(doc, () => {
      stop();
      const active = focusedElement(doc, known);
      if (active === null || active === doc.body || active === before) move();
    });
  };
  // Capture: a Tab into the frame gives the focus to the document in Firefox, and the window gets no event of its own.
  view.addEventListener('focus', onFocus, true);
  doc.addEventListener('pointerdown', stop, true);
  waiting.set(doc, stop);
}

/**
 * Moves focus for something that is not an action of the user in this document at this moment, such as the end of an
 * exit animation or an answer of a server. In a frame it never takes the focus out of the page around it.
 *
 * @remarks
 * While the user may be in the page around the frame, the move waits. It runs when the frame gets the focus with no
 * element focused, and it is dropped when the user presses or focuses an element there, or when a later move or a new
 * overlay comes.
 *
 * @param target - The element that gets the focus, or an element of its document when `move` finds it. Nothing moves
 *   without one.
 * @param move - Moves the focus, when a plain `focus()` is not enough. It may run later, so it reads the state again.
 * @param known - Nodes in the closed shadow roots that can hold the focus. The target is always one.
 * @example
 * moveFocusInFrame(document.querySelector('button'));
 * @internal
 */
export function moveFocusInFrame(
  target: HTMLElement | null | undefined,
  move: () => void = () => target?.focus(),
  known: readonly (Node | null)[] = [],
): void {
  if (!target) return;
  const doc = target.ownerDocument;
  dropWaitingMove(doc);
  const view = doc.defaultView;
  if (view && mayBeAround(doc)) waitForFocus(doc, view, move, [target, ...known]);
  else move();
}

/**
 * Closes a native dialog without the focus move of the browser. That move goes to the element that had the focus before
 * the dialog opened, also while the user is in the page around the frame or a next dialog has opened. The caller returns
 * the focus with `captureFocusReturn`.
 *
 * @param dialog - The open dialog.
 * @example
 * closeNativeDialog(document.querySelector('dialog')!);
 * @internal
 */
export function closeNativeDialog(dialog: HTMLDialogElement): void {
  const doc = dialog.ownerDocument;
  // The browser cannot focus an element of an inert page, and `close()` has no option for it. A modal dialog below is
  // not blocked by an inert page around it, so it needs its own `inert`.
  const blocked = [doc.body, ...openModals(dialog)].filter(
    (element) => element !== dialog && !element.hasAttribute('inert'),
  );
  for (const element of blocked) element.setAttribute('inert', '');
  dialog.close();
  for (const element of blocked) element.removeAttribute('inert');
}
