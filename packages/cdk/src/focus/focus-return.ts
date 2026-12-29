import { containsDeep } from '@cocokits/utils';
import { focusedElement } from '../deep-active-element';
import { openModals } from '../modal-dialog';
import { liveTrigger } from '../overlay-triggers';
import { shadowRootsAround } from '../shadow-roots';
import { trackInput } from './focus-visible';
import { dropWaitingMove, moveFocusInFrame } from './frame-focus';
import { firstFocusIn } from './tabbables';

/** Options of {@link captureFocusReturn}. */
export interface FocusReturnOptions {
  /** Returns the element that opened the overlay, or `null` when it is gone or there is none. */
  readonly getTrigger: () => HTMLElement | null;
  /**
   * Where focus goes back to.
   * `'trigger'` is the trigger, and `'opener'` is the element that had focus when {@link captureFocusReturn} ran.
   * Use `'opener'` for a dialog without a trigger.
   *
   * @remarks
   * When nothing had focus as the overlay opened, `'opener'` is the opener of an overlay that this one replaced, else
   * the trigger.
   *
   * @cckValue trigger - Focus goes back to the trigger.
   * @cckValue opener - Focus goes back to the element that had focus when the function ran.
   * @defaultValue 'trigger'
   */
  readonly restoreTo?: 'opener' | 'trigger' | undefined;
  /**
   * The document the overlay belongs to. Set it when the overlay has no trigger or content yet, such as a
   * dialog without a trigger in an iframe or a shadow tree.
   * When not set, the document comes from the trigger or the content.
   */
  readonly document?: Document | undefined;
  /**
   * Returns the overlay content. Focus inside it still belongs to the overlay, so closing returns it to the trigger.
   * Focus anywhere else is left alone, and when this is not set, any focused element counts as outside.
   */
  readonly getContent?: (() => Element | null) | undefined;
  /**
   * A node of the place where the overlay is used. Set it for an overlay that may have no trigger: its opener can be in
   * a closed shadow root, which only a node in it shows.
   * @internal
   */
  readonly near?: Node | null | undefined;
}

/** Returns focus to the trigger when an overlay closes. */
export interface FocusReturn {
  /**
   * Focuses the trigger or the opener. When it is gone, focus goes to that of an overlay that opened before this one
   * and closed while this one was open.
   *
   * @remarks
   * Such an overlay is the menu whose item opened a dialog, or the dialog that this one replaced. The newest one whose
   * element takes the focus counts. When there is none, focus goes into the newest open modal dialog, else to the body
   * of its document.
   * When this was a modal dialog and a dialog opened over it that stays, focus goes into that dialog.
   *
   * After a key press it asks the browser to show the focus ring; otherwise the browser decides.
   * The page does not scroll, because the user may have scrolled while the overlay closed. It scrolls only to a `place`.
   *
   * It does nothing when the user already moved focus to another element outside the overlay, such as a button they clicked.
   *
   * In a frame it never takes focus out of the page around the frame. The return then waits, also after `destroy()`.
   * It runs when the frame gets focus with no element focused. A press in the frame or a new
   * overlay there drops it.
   *
   * @param place - The element that the app chose for the focus, in place of the trigger or the opener. `null` when
   * the app chose one that is not there.
   */
  restore(place?: HTMLElement | null): void;
  /**
   * Stops the return. After this, `restore()` does nothing.
   *
   * @remarks
   * The document keeps the return until `restore()` or `destroy()` runs. Call it when the overlay closes without
   * returning focus.
   */
  destroy(): void;
}

/** A focus return whose overlay is open or closing: it has not restored focus yet. */
interface Pending {
  /** The order of the capture; an overlay opened from this one has a higher one. */
  readonly order: number;
  readonly getContent: () => Element | null;
  /** Its own target, or `null` when that is not in the document. */
  readonly getTarget: () => HTMLElement | null;
  /** Nodes that show the closed shadow roots around it, also when the trigger and the content have gone. */
  readonly getKnown: () => (Node | null)[];
  /** Whether the app chose the target. The page scrolls only to such a place. */
  readonly isPlace: () => boolean;
  /** Whether the target is only a trigger: the overlay asked for its opener, but nothing had the focus as it opened. */
  readonly isGuess: () => boolean;
  /** The overlays that opened before this one and closed while it was open: their targets stand for its own. */
  readonly standIns: Set<Pending>;
  /** The modal dialogs that were open when it opened: they blocked it, so it may not have taken the focus. */
  readonly blockedBy: ReadonlySet<Pending>;
}

const pendingReturns = new WeakMap<Document, Set<Pending>>();
let captures = 0;

function pendingIn(doc: Document): Set<Pending> {
  let set = pendingReturns.get(doc);
  if (!set) pendingReturns.set(doc, (set = new Set()));
  return set;
}

/**
 * Lets the target of a closing overlay stand for the targets of the overlays opened after it, such as a dialog that an
 * item of this menu opened. Pending returns whose content left the document are dropped: they can never hold focus again.
 */
function standForLater(self: Pending, doc: Document): void {
  const set = pendingIn(doc);
  for (const other of set) {
    const content = other.getContent();
    if (content && !content.isConnected) set.delete(other);
    else if (other.order > self.order) [self, ...self.standIns].forEach((standIn) => other.standIns.add(standIn));
  }
}

/** The nodes that this overlay and its stand-ins know. */
const knownTo = (self: Pending): (Node | null)[] => [self, ...self.standIns].flatMap((pending) => pending.getKnown());

/**
 * Focuses the own target, else the newest one among the stand-ins that takes the focus. One that is in the document may
 * not take it: it can be in a closed dialog that stays there. A guess comes last: a dialog that replaced another one
 * can open when that one has left the document, and nobody pressed its own trigger.
 */
function focusTarget(self: Pending, doc: Document, ring: boolean): boolean {
  const known = knownTo(self);
  const before = focusedElement(doc, known);
  const targets = [self, ...self.standIns].sort(
    (a, b) => Number(a.isGuess()) - Number(b.isGuess()) || b.order - a.order,
  );
  return targets.some((pending) => {
    focusAfterClose(pending.getTarget(), ring, !pending.isPlace());
    return focusedElement(doc, known) !== before;
  });
}

/** The newest open `<dialog>` that this modal dialog blocked when it opened and that does not go away with it. */
function laterDialog(self: Pending, doc: Document): HTMLElement | undefined {
  const own = self.getContent();
  return [...pendingIn(doc)]
    .filter((other) => other.blockedBy.has(self))
    .map((other) => other.getContent() as HTMLElement | null)
    .findLast((content): content is HTMLDialogElement =>
      Boolean(
        content?.isConnected &&
        content.matches('dialog[open]') &&
        content.dataset['state'] !== 'closed' &&
        !(own && containsDeep(own, content)),
      ),
    );
}

/** Whether the user moved focus to a focusable element outside the overlay content. */
function movedAway(doc: Document, active: Element | null, content: Element | null): boolean {
  if (active === null || active === doc.body || active === doc.documentElement) return false;
  return !(content && containsDeep(content, active));
}

/** The focused element, or `null` when nothing has focus (Safari does not focus a button on click). */
function captureOpener(doc: Document | null, known: readonly (Node | null | undefined)[]): HTMLElement | null {
  const active = doc ? focusedElement(doc, known) : null;
  return active && active !== doc?.body && active !== doc?.documentElement ? (active as HTMLElement) : null;
}

/**
 * Focuses the trigger of an overlay that closed, or the element that takes its place.
 *
 * @remarks
 * The focus moves after the key event. Firefox then repeats the ring of the focus before it, such as an old press, so
 * a close by key asks for the ring. After a press the browser decides.
 *
 * @param element - The element that gets the focus. Nothing moves without one.
 * @param byKey - Whether a key closed the overlay.
 * @param preventScroll - Whether the page stays where it is.
 * @example
 * focusAfterClose(document.querySelector<HTMLElement>('#trigger'), true);
 * @internal
 */
export function focusAfterClose(element: HTMLElement | null | undefined, byKey: boolean, preventScroll = true): void {
  element?.focus({ preventScroll, ...(byKey && { focusVisible: true }) });
}

/**
 * Prepares the return of focus when an overlay closes. Call it when the overlay opens, and call `restore()` when it closes.
 *
 * @remarks
 * Call it before the overlay attaches. It remembers the document and, with `restoreTo: 'opener'`, the focused
 * element then, in case they are gone later.
 *
 * @param options - The trigger, and optionally the content, the document and where focus goes back to.
 * @returns The focus return. Call `restore()` when the overlay closes and `destroy()` when you are done.
 * @example
 * const trigger = document.querySelector<HTMLElement>('#trigger')!;
 * const dialog = document.querySelector<HTMLDialogElement>('#dialog')!;
 * const focusReturn = captureFocusReturn({ getTrigger: () => trigger, getContent: () => dialog });
 * dialog.showModal();
 * // When the dialog closes:
 * focusReturn.restore();
 * focusReturn.destroy();
 */
export function captureFocusReturn(options: FocusReturnOptions): FocusReturn {
  const first = options.getTrigger();
  const remembered = options.document ?? first?.ownerDocument ?? options.getContent?.()?.ownerDocument ?? null;
  const places = [first, options.getContent?.(), options.near];
  const before = captureOpener(remembered, places);
  const opener = options.restoreTo === 'opener' ? before : null;
  // Notes what is around it now: the overlay that holds it can be gone before the next host asks.
  liveTrigger(opener ?? first);
  let chosen: HTMLElement | null | undefined;
  const getChosenOrOwn = (): HTMLElement | null => (chosen === undefined ? (opener ?? options.getTrigger()) : chosen);
  // The trigger and the content can leave their root before the focus goes back.
  const roots = [...places, before].flatMap(shadowRootsAround);
  let destroyed = false;
  const input = remembered ? trackInput(remembered) : null;
  const self: Pending = {
    order: (captures += 1),
    getContent: () => options.getContent?.() ?? null,
    getTarget: () => {
      const target = getChosenOrOwn();
      return target?.isConnected ? target : null;
    },
    getKnown: () => [...roots, getChosenOrOwn(), self.getContent()],
    isPlace: () => chosen !== undefined,
    isGuess: () => chosen === undefined && options.restoreTo === 'opener' && opener === null,
    standIns: new Set(),
    blockedBy: new Set(
      remembered && [...pendingIn(remembered)].filter((other) => other.getContent()?.matches(':modal')),
    ),
  };
  if (remembered) {
    dropWaitingMove(remembered);
    pendingIn(remembered).add(self);
  }
  const settle = (): void => {
    input?.stop();
    if (remembered) pendingIn(remembered).delete(self);
  };
  return {
    restore(place) {
      if (destroyed) return;
      chosen = place;
      const ring = input?.last === 'keyboard';
      settle();
      const doc = getChosenOrOwn()?.ownerDocument ?? remembered;
      if (!doc) return;
      standForLater(self, doc);
      const active = focusedElement(doc, knownTo(self));
      // A form that closes a native dialog gives the focus back to the element before it: the user did not move it.
      const given = place != null && before !== null && active === before && !containsDeep(place, active);
      if (!given && movedAway(doc, active, self.getContent())) return;
      const move = (): void => {
        // A dialog that is not modal cannot take the focus while this one still blocks the page, and it closes when
        // the focus goes to an element outside it.
        let dialog = laterDialog(self, doc);
        if (!dialog) {
          if (focusTarget(self, doc, ring) || given) return;
          // An open modal dialog blocks everything outside it, so the focus belongs in the newest one.
          dialog = openModals(doc).at(-1);
        }
        if (dialog) focusAfterClose(firstFocusIn(dialog), ring);
        else {
          // The body is not focusable by itself: blur what still has focus so the document falls back to it.
          (focusedElement(doc, knownTo(self)) as HTMLElement | null)?.blur();
          doc.body.focus({ preventScroll: true });
        }
      };
      moveFocusInFrame(doc.body, move, knownTo(self));
    },
    destroy() {
      destroyed = true;
      settle();
    },
  };
}
