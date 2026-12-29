import { isScrollbarPress } from '../scrollbar-press';
import { shadowRootsAround } from '../shadow-roots';
import { createIntent } from './dismiss-intent';
import type { DismissReason } from './dismiss-reason';
import { eventTarget, orderLayers } from './layer';
import type { Layer } from './layer';
import { collectLayers } from './press';

/** @internal How long after the finger went up a `click` may still come. WebKit waits up to 350 ms for a double tap. */
export const CLICK_WAIT = 500;

/**
 * WebKit sends no `click` for a tap on something that does not look clickable, and a touch press waits for it. A
 * listener on `<html>` makes the page look clickable; one on the document does not. An iPhone needs the cursor of
 * `createIosCursor` too, as far as is known: the listener alone was not checked on a device.
 */
const listenOnly = (): void => undefined;

/** A press outside at least one layer that listens for it. */
interface Press {
  readonly event: PointerEvent;
  /** The layers that the press asks, from the top down. */
  readonly asked: readonly Layer[];
  /** The stack as the press found it, from the bottom up. A layer can go away while the press runs. */
  readonly order: readonly Layer[];
  isDecided: boolean;
  refusedBy: Layer | null;
  /** Whether a focus that moves now was moved by the press. */
  isActive: boolean;
  /** Its `click` came, so nothing more belongs to it. */
  isOver: boolean;
  /** The pointer went up long ago and no `click` came. */
  isStale: boolean;
  /** The last focus move outside while the press was not decided. */
  held: { readonly layers: readonly Layer[]; readonly target: Node | null; readonly event: FocusEvent } | null;
}

/** @internal Gives the layers their intents from the top down. A refused intent stops the rest; its layer is returned. */
export function raise(collected: readonly Layer[], reason: DismissReason, event: Event): Layer | null {
  for (const layer of collected) {
    if (layer.destroyed || layer.exited) continue;
    const intent = createIntent(reason, event);
    layer.onDismiss(intent);
    if (intent.defaultPrevented) return layer;
  }
  return null;
}

/**
 * @internal Raises `outside-press` and `focus-out` for the layers of a document.
 *
 * One press asks a layer at most once. A layer that listens for the press does not hear of the focus that the press
 * moves, and a refused press keeps that from the layers below too. A focus that moves before the press is decided
 * waits: always on touch, and with a mouse or a pen when a `pointerdown` handler moves it. It counts only when the
 * press ends undecided.
 */
export function watchPressAndFocus(
  doc: Document,
  layers: readonly Layer[],
): {
  /** Finds the shadow roots of the layers again. */
  sync(): void;
  /** A key ends the press. */
  end(): void;
  stop(): void;
} {
  // A press is decided when it starts but dispatched after the target's handlers could prevent it: a mouse or pen
  // press in the bubble phase, a touch press on the `click` that follows (a scroll, a pan or a long press has none).
  let press: Press | null = null;
  let inactive: ReturnType<typeof setTimeout> | undefined;
  let stale: ReturnType<typeof setTimeout> | undefined;

  const roots = new Set<ShadowRoot>();
  let lastFocusIn: FocusEvent | null = null;

  const known = (): (Element | null)[] => layers.flatMap((layer) => layer.getInside());
  const targetOf = (event: Event): Node | null => eventTarget(event, known());
  const collectFocusOut = (target: Node | null): Layer[] => collectLayers(orderLayers(layers), 'focus-out', target);
  const raiseFocusOut = (found: readonly Layer[], target: Node | null, event: Event): void => {
    const still = collectFocusOut(target);
    raise(
      found.filter((layer) => still.includes(layer)),
      'focus-out',
      event,
    );
  };
  /** The layers that hear of a focus that a decided press moved. */
  const notAsked = ({ asked, order, refusedBy }: Press, found: readonly Layer[]): Layer[] => {
    const keptOut = refusedBy ? order.slice(0, order.indexOf(refusedBy)) : [];
    return found.filter((layer) => !asked.includes(layer) && !keptOut.includes(layer));
  };

  const end = (): void => {
    clearTimeout(stale);
    const held = press?.held;
    press = null;
    if (held) raiseFocusOut(held.layers, held.target, held.event);
  };

  const decide = (current: Press): void => {
    clearTimeout(stale);
    if (current.event.defaultPrevented) {
      end();
      return;
    }
    current.isDecided = true;
    current.refusedBy = raise(current.asked, 'outside-press', current.event);
    const { held } = current;
    current.held = null;
    if (!held) return;
    // As in onFocusIn: what mounts with the focus adds its layer first.
    queueMicrotask(() => {
      raiseFocusOut(notAsked(current, held.layers), held.target, held.event);
    });
  };

  /** The browser moves the focus right after the event, and the handlers of the app in the same task. */
  const activate = (): void => {
    const current = press;
    if (!current) return;
    current.isActive = true;
    clearTimeout(inactive);
    inactive = setTimeout(() => {
      current.isActive = false;
      // The app stopped the `pointerdown` of a mouse or a pen, so nothing decides this press.
      const isLost = !current.isDecided && current.event.pointerType !== 'touch';
      if (press === current && (current.isOver || isLost)) end();
    }, 0);
  };

  const onPointerDown = (event: PointerEvent): void => {
    sync();
    end();
    if (event.defaultPrevented) return;
    const target = targetOf(event);
    if (isScrollbarPress(doc, event, target)) return;
    const order = orderLayers(layers);
    const asked = collectLayers(order, 'outside-press', target, event);
    if (asked.length === 0) return;
    press = {
      event,
      asked,
      order,
      isDecided: false,
      refusedBy: null,
      isActive: false,
      isOver: false,
      isStale: false,
      held: null,
    };
    activate();
  };

  const onPointerDownBubble = (event: PointerEvent): void => {
    if (press?.event === event && event.pointerType !== 'touch') decide(press);
  };

  const onPointerUp = (event: PointerEvent): void => {
    const current = press;
    if (current?.event.pointerId !== event.pointerId) return;
    activate();
    clearTimeout(stale);
    stale = setTimeout(() => {
      current.isStale = true;
      if (current.held) end();
    }, CLICK_WAIT);
  };

  const onPointerCancel = (event: PointerEvent): void => {
    if (press?.event.pointerId === event.pointerId) end();
  };

  const onClick = (event: MouseEvent): void => {
    // A busy page delivers the click of the press late; a click with no count comes from code.
    if (press?.isStale && event.detail === 0) press = null;
    if (!press) return;
    activate();
    press.isOver = true;
    if (!press.isDecided && press.event.pointerType === 'touch') decide(press);
  };

  /** Keeps the focus-out of the layers that wait for the press, and returns the others: the layers above them. */
  const hold = (current: Press, found: readonly Layer[], target: Node | null, event: FocusEvent): Layer[] => {
    const { asked, order } = current;
    const known = order.slice(0, order.findIndex((layer) => layer === asked[0]) + 1);
    const waits = (layer: Layer): boolean => known.includes(layer);
    const waiting = found.filter(waits);
    current.held = waiting.length > 0 ? { layers: waiting, target, event } : null;
    return found.filter((layer) => !waits(layer));
  };

  const onFocusIn = (event: FocusEvent): void => {
    // A move that crosses a root is heard by the document and by the root.
    if (event === lastFocusIn) return;
    lastFocusIn = event;
    sync();
    if (press?.isStale) press = null;
    const current = press;
    // Read now: after the event its path is empty.
    const target = targetOf(event);
    let found = collectFocusOut(target);
    if (current && !current.isDecided) found = hold(current, found, target, event);
    if (found.length === 0) return;
    const moved = current?.isDecided && current.isActive ? current : null;
    // An element can take the focus as it mounts, before its overlay adds its own layer in the same task. So a layer
    // gets an intent only when the target is still outside it once that task has finished.
    queueMicrotask(() => {
      raiseFocusOut(moved ? notAsked(moved, found) : found, target, event);
    });
  };

  // The document hears no focus that moves inside one shadow root, so the roots around the layers listen too. An
  // element can appear after its layer, so they are read again before a press or a key moves the focus.
  const sync = (): void => {
    const needed = new Set(known().flatMap((element) => shadowRootsAround(element)));
    for (const root of roots) {
      if (needed.has(root)) continue;
      root.removeEventListener('focusin', onFocusIn as EventListener, true);
      roots.delete(root);
    }
    for (const root of needed) {
      if (roots.has(root)) continue;
      root.addEventListener('focusin', onFocusIn as EventListener, true);
      roots.add(root);
    }
  };

  doc.addEventListener('pointerdown', onPointerDown, true);
  doc.addEventListener('pointerdown', onPointerDownBubble);
  doc.addEventListener('pointerup', onPointerUp, true);
  doc.addEventListener('pointercancel', onPointerCancel, true);
  doc.addEventListener('mousedown', activate, true);
  doc.addEventListener('mouseup', activate, true);
  doc.addEventListener('click', onClick, true);
  doc.addEventListener('focusin', onFocusIn, true);
  doc.documentElement.addEventListener('click', listenOnly);
  return {
    sync,
    end() {
      sync();
      end();
    },
    stop() {
      for (const root of roots) root.removeEventListener('focusin', onFocusIn as EventListener, true);
      roots.clear();
      clearTimeout(inactive);
      clearTimeout(stale);
      doc.removeEventListener('pointerdown', onPointerDown, true);
      doc.removeEventListener('pointerdown', onPointerDownBubble);
      doc.removeEventListener('pointerup', onPointerUp, true);
      doc.removeEventListener('pointercancel', onPointerCancel, true);
      doc.removeEventListener('mousedown', activate, true);
      doc.removeEventListener('mouseup', activate, true);
      doc.removeEventListener('click', onClick, true);
      doc.removeEventListener('focusin', onFocusIn, true);
      doc.documentElement.removeEventListener('click', listenOnly);
    },
  };
}
