import { visuallyHiddenStyle } from '@cocokits/utils';
import type { ToastPriority } from './toast.types';

/** How long the text of an announcement stays in its region, in milliseconds. */
const HOLD_MS = 1000;

/** Options of {@link createToastAnnouncer}. */
export interface ToastAnnouncerOptions {
  /** The element that holds the two regions. Make the announcer before the first toast, so the regions exist before their text. */
  readonly parent: Element;
  /**
   * Runs a callback one animation frame later; tests pass their own.
   * @defaultValue `requestAnimationFrame`
   */
  readonly requestFrame?: ((callback: () => void) => void) | undefined;
}

/** Two visually hidden live regions and the way to speak into them. */
export interface ToastAnnouncer {
  /** The region of each priority: `low` is `aria-live="polite"`, `high` is `aria-live="assertive"`. */
  readonly regions: Readonly<Record<ToastPriority, HTMLElement>>;
  /**
   * Adds a text to the region of the priority one animation frame later and removes it 1000 ms after that.
   *
   * @param text - What a screen reader says.
   * @param priority - Which region to use.
   */
  announce(text: string, priority: ToastPriority): void;
  /** Removes the regions and stops the pending texts. Calling it again does nothing. */
  destroy(): void;
}

function createRegion(doc: Document, live: 'polite' | 'assertive'): HTMLElement {
  const region = doc.createElement('div');
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', live);
  region.setAttribute('aria-atomic', 'true');
  Object.assign(region.style, visuallyHiddenStyle);
  return region;
}

/**
 * Makes the two live regions of the toasts and speaks into them. One announcer serves every toast of a stack:
 * the regions exist before the first text, and the text of a toast is added one frame after it rendered, so a screen reader notices the change.
 *
 * @param options - The element that holds the regions.
 * @returns The announcer. Call `destroy()` when the stack goes away.
 * @example
 * const announcer = createToastAnnouncer({ parent: document.body });
 * announcer.announce('File saved', 'low');
 */
export function createToastAnnouncer(options: ToastAnnouncerOptions): ToastAnnouncer {
  const doc = options.parent.ownerDocument;
  const requestFrame = options.requestFrame ?? ((callback) => void doc.defaultView?.requestAnimationFrame(callback));
  const regions = { low: createRegion(doc, 'polite'), high: createRegion(doc, 'assertive') };
  options.parent.append(regions.low, regions.high);
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let destroyed = false;
  return {
    regions,
    announce(text, priority) {
      requestFrame(() => {
        if (destroyed) return;
        const item = doc.createElement('div');
        item.textContent = text;
        regions[priority].append(item);
        const timer = setTimeout(() => {
          timers.delete(timer);
          item.remove();
        }, HOLD_MS);
        timers.add(timer);
      });
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      timers.forEach(clearTimeout);
      timers.clear();
      regions.low.remove();
      regions.high.remove();
    },
  };
}
