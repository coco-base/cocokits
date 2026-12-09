import { createPortalHost, resolveOverlayContainer, type PortalHost } from '@cocokits/cdk/portal';
import { deepActiveElement } from '@cocokits/cdk/focus';
import type { Direction, ModeCollection } from '@cocokits/shared';
import { createToastAnnouncer, type ToastAnnouncer } from './toast-announcer';

/** Options of {@link createToastLayer}. */
export interface ToastLayerOptions {
  /** The document to work in. @defaultValue `document` */
  readonly doc?: Document | undefined;
  /** The mode collections of the theme; the host copies the page modes from the anchor. @defaultValue [] */
  readonly modeCollections?: readonly ModeCollection[] | undefined;
  /** The direction the host carries. @defaultValue the computed `direction` of the anchor */
  readonly getDirection?: (() => Direction) | undefined;
  /** Runs a callback one animation frame later, for the announcer. @defaultValue `requestAnimationFrame` */
  readonly requestFrame?: ((callback: () => void) => void) | undefined;
}

/** The one element of a toast stack in the top layer, and what it needs to follow a modal dialog. */
export interface ToastLayer {
  /**
   * The layer element: a stable `div` that holds the two live regions and the viewport. It is not a part and has no
   * class. It never changes; only its parent does.
   */
  readonly element: HTMLElement;
  /** The two live regions of the layer. */
  readonly announcer: ToastAnnouncer;
  /**
   * Moves the layer into the modal dialog that holds focus, or back to the body, when that changed. The toasts,
   * their timers and their elements stay. Called on every `focusin` and on the `close` of the dialog that holds the
   * layer by itself; the store calls it before it adds or updates a toast.
   */
  check(): void;
  /** Shows the layer again so it is above a popover or menu that opened earlier. It keeps focus and starts no animation. */
  raise(): void;
  /** Removes the layer, the host and the listeners. Calling it again does nothing. */
  destroy(): void;
}

/** `Element.moveBefore` where the engine has it (Chromium, Firefox); it moves a node without restarting its animations. */
interface MoveBefore {
  moveBefore?(node: Node, child: Node | null): void;
}

/**
 * Makes the layer that holds the toasts. It is one `div` in a cdk portal host, so it is in the top layer. While a
 * modal dialog is open everything outside it is inert, so the layer follows the dialog that holds focus:
 * the anchor is the container {@link resolveOverlayContainer} returns for the focused element, else the body.
 *
 * @remarks
 * Private to the Toast: nothing else needs a live region that follows a dialog. Call it in the browser, once the
 * component is mounted. It makes the announcer, so the live regions exist before the first toast.
 *
 * @param options - The document, the mode collections and the direction.
 * @returns The layer. Call `destroy()` when the stack goes away.
 * @example
 * const layer = createToastLayer();
 * layer.element.append(viewport);
 */
export function createToastLayer(options: ToastLayerOptions = {}): ToastLayer {
  const doc = options.doc ?? document;
  const element = doc.createElement('div');
  const announcer = createToastAnnouncer({ parent: element, requestFrame: options.requestFrame });

  const currentAnchor = (): Element => {
    const container = resolveOverlayContainer(deepActiveElement(doc) ?? doc.body);
    return container.nodeType === 1 ? (container as Element) : doc.body;
  };
  let anchor = currentAnchor();
  const makeHost = (): PortalHost =>
    createPortalHost({
      getTrigger: () => anchor,
      modeCollections: options.modeCollections,
      getDirection: options.getDirection,
    });
  let host = makeHost();
  host.element.append(element);

  const check = (): void => {
    anchor = currentAnchor();
    if (host.element.parentNode === resolveOverlayContainer(anchor)) return;
    const next = makeHost();
    moveInto(next);
    host.destroy();
    host = next;
  };
  /**
   * `moveBefore` keeps the animations running, but it throws when the layer is in a tree that left the document (the
   * dialog that held it was removed before it could tell): then the element is appended.
   */
  const moveInto = (target: PortalHost): void => {
    const mover = target.element as MoveBefore;
    if (mover.moveBefore && element.isConnected) {
      try {
        mover.moveBefore(element, null);
        return;
      } catch {
        // A different root: the plain move below.
      }
    }
    target.element.append(element);
  };
  const onClose = (event: Event): void => {
    if (event.target === host.element.parentNode) check();
  };
  doc.addEventListener('focusin', check);
  doc.addEventListener('close', onClose, true);

  let destroyed = false;
  return {
    element,
    announcer,
    check,
    raise() {
      try {
        host.element.hidePopover();
        host.element.showPopover();
      } catch {
        // No top layer (an engine without the Popover API): the host stays where it is.
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      doc.removeEventListener('focusin', check);
      doc.removeEventListener('close', onClose, true);
      announcer.destroy();
      element.remove();
      host.destroy();
    },
  };
}
