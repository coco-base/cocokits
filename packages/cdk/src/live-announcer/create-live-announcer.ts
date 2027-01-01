import { visuallyHiddenStyle } from '@cocokits/utils';
import { resolveOverlayContainer, type OverlayContainer } from '../portal';

/** How long a text stays in its region, in milliseconds. */
const HOLD_MS = 1000;
/** How old a region is at least when it gets a text, in milliseconds. Safari does not speak a text that is added sooner. */
const SETTLE_MS = 100;

/** Options of {@link createLiveAnnouncer}. */
export interface LiveAnnouncerOptions {
  /** The element that the announcements are about. It decides where the live region is. */
  readonly element: Element;
  /**
   * Runs a callback one animation frame later. Pass your own in a test.
   * @defaultValue `requestAnimationFrame`
   */
  readonly requestFrame?: ((callback: () => void) => void) | undefined;
}

/** Speaks short messages about one element to a screen reader. */
export interface LiveAnnouncer {
  /**
   * Says a text when the screen reader is idle. The text is trimmed, and an empty one says nothing.
   * A newer text replaces an older one.
   *
   * @remarks
   * The text goes into the live region one animation frame later, and it is removed 1000 ms after that. A new region
   * waits until it is 100 ms old before it takes a text.
   *
   * It calls `update()` first. When the element moved since the last check, the text waits for the new region.
   *
   * @param text - What the screen reader says.
   * @example
   * announcer.announce('Changes saved');
   */
  announce(text: string): void;
  /**
   * Checks again where the live region has to be, and says nothing. Call it after the element moved, or after the
   * dialog around it became modal. The new region is then there before the next text.
   *
   * @example
   * dialog.showModal();
   * announcer.update();
   */
  update(): void;
  /** Stops a pending text and releases the live region. Calling it again does nothing. */
  destroy(): void;
}

/** The live region of one container, shared by every announcer whose element belongs there. */
interface Region {
  readonly element: HTMLElement;
  readonly createdAt: number;
  holders: number;
}

const regions = new WeakMap<OverlayContainer, Region>();

function acquireRegion(container: OverlayContainer, doc: Document): Region {
  let region = regions.get(container);
  if (!region) {
    const element = doc.createElement('div');
    element.setAttribute('aria-live', 'polite');
    element.setAttribute('aria-atomic', 'true');
    Object.assign(element.style, visuallyHiddenStyle);
    container.append(element);
    region = { element, createdAt: performance.now(), holders: 0 };
    regions.set(container, region);
  }
  region.holders += 1;
  return region;
}

function releaseRegion(container: OverlayContainer, region: Region): void {
  region.holders -= 1;
  if (region.holders > 0) return;
  region.element.remove();
  regions.delete(container);
}

/**
 * Creates an announcer that speaks short status messages, such as "Changes saved", through a screen reader. Nothing is
 * visible, and the focus does not move.
 *
 * @remarks
 * The messages go into a visually hidden `aria-live="polite"` region, so they wait until the screen reader is idle. A
 * region must be in the page before its text. So create the announcer early, not at the moment you need to speak.
 *
 * The region is in the container that `resolveOverlayContainer` of `@cocokits/cdk/portal` returns for the element. That
 * is the `<body>`, an open modal dialog, the fullscreen element or a shadow root. Content outside an open modal dialog
 * is inert and would stay silent. Announcers with the same container share one region, and the last one removes it.
 *
 * Call it in the browser. The region has inline styles, because it is not part of your component.
 *
 * @param options - The element that the announcements are about.
 * @returns The announcer. Call `destroy()` when you are done.
 * @example
 * const button = document.querySelector<HTMLElement>('#save')!;
 * const announcer = createLiveAnnouncer({ element: button });
 * button.addEventListener('click', () => {
 *   announcer.announce('Changes saved');
 * });
 * // Later, when you are done:
 * announcer.destroy();
 */
export function createLiveAnnouncer(options: LiveAnnouncerOptions): LiveAnnouncer {
  const { element } = options;
  const doc = element.ownerDocument;
  const requestFrame = options.requestFrame ?? ((callback) => void doc.defaultView?.requestAnimationFrame(callback));
  let container = resolveOverlayContainer(element);
  let region = acquireRegion(container, doc);
  /** Counts the texts: a frame or a timer of an older one does nothing. */
  let latest = 0;
  let waitTimer: ReturnType<typeof setTimeout> | undefined;
  let holdTimer: ReturnType<typeof setTimeout> | undefined;
  let spoken: HTMLElement | undefined;
  let destroyed = false;

  const update = (): void => {
    if (destroyed) return;
    const next = resolveOverlayContainer(element);
    if (next === container) return;
    const nextRegion = acquireRegion(next, doc);
    releaseRegion(container, region);
    container = next;
    region = nextRegion;
  };

  const clearSpoken = (): void => {
    clearTimeout(holdTimer);
    spoken?.remove();
    spoken = undefined;
  };

  /** Writes the text now, or when the region is old enough. The region can change while the text waits. */
  const write = (text: string): void => {
    const wait = region.createdAt + SETTLE_MS - performance.now();
    if (wait > 0) {
      waitTimer = setTimeout(() => {
        write(text);
      }, wait);
      return;
    }
    clearSpoken();
    spoken = doc.createElement('div');
    spoken.textContent = text;
    region.element.replaceChildren(spoken);
    holdTimer = setTimeout(clearSpoken, HOLD_MS);
  };

  return {
    announce(text) {
      const trimmed = text.trim();
      if (destroyed || !trimmed) return;
      update();
      latest += 1;
      const current = latest;
      clearTimeout(waitTimer);
      requestFrame(() => {
        if (!destroyed && current === latest) write(trimmed);
      });
    },
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clearTimeout(waitTimer);
      clearSpoken();
      releaseRegion(container, region);
    },
  };
}
