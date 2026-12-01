import { getTabbables } from '@cocokits/cdk/focus';
import { chipAnatomy } from './chip.anatomy';
import type { ChipPlace } from './chip.types';

const ENABLED_BUTTON = 'button:not(:disabled)';

/**
 * Where a chip sits: its parent element and the element before it. An adapter records it while focus is inside
 * the chip, so it can still find the spot after the chip left. Reads the DOM; call it after mount.
 *
 * @param chip - The mounted chip root.
 * @returns The parent and the previous sibling element (`null` when the chip is first). A chip with no parent
 * element reports the body of its document.
 */
export function getChipPlace(chip: Element): ChipPlace {
  return { parent: chip.parentElement ?? chip.ownerDocument.body, previous: chip.previousElementSibling };
}

/** The first enabled button of a chip: its toggle, else its remove button; `null` when the chip has none. */
function focusStopOf(chip: Element): HTMLElement | null {
  return chip.matches(`.${chipAnatomy.classes.root}`) ? chip.querySelector<HTMLElement>(ENABLED_BUTTON) : null;
}

/**
 * Finds where focus goes after a chip left the page while focus was inside it: the first enabled button of the next
 * chip, else of the previous chip (chips with the same parent), else the last tabbable element before the spot,
 * else the first tabbable element after it. Reads the DOM; call it once the chip is detached.
 *
 * @param place - The place recorded by {@link getChipPlace} before the chip left. When its previous sibling left
 * too, the spot is the start of the parent.
 * @returns The element to focus, or `null` when the page has none.
 */
export function getChipFocusAfterRemove(place: ChipPlace): HTMLElement | null {
  const { parent, previous } = place;
  if (!parent.isConnected) return null;
  const siblings = Array.from(parent.children);
  const at = previous === null ? 0 : siblings.indexOf(previous) + 1;
  const stops = [...siblings.slice(at), ...siblings.slice(0, at).reverse()].map(focusStopOf);
  const stop = stops.find(Boolean);
  if (stop) return stop;
  const spot = parent.ownerDocument.createRange();
  spot.setStart(parent, at);
  const tabbables = getTabbables(parent.ownerDocument.documentElement);
  const before = tabbables.filter((element) => spot.comparePoint(element, 0) < 0);
  return before.at(-1) ?? tabbables[before.length] ?? null;
}
