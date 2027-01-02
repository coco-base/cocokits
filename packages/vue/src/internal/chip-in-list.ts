import type { InjectionKey } from 'vue';

/**
 * What a Chip List gives the chips inside it, written or drawn by the list. The chips are found by position: the nth
 * chip, a direct child of the list root, is the chip of the nth value.
 *
 * @internal
 */
export interface ChipListLink {
  /** Whether the list disables every chip (it is disabled or read-only). */
  readonly disabled: () => boolean;
  /** Removes the entry at the position of this chip, after the chip has reported its own removal. */
  readonly remove: (chip: HTMLElement) => void;
  /**
   * Writes the selected state of the entry at the position of this chip, after the chip has reported it. The state is
   * given and not flipped, because the parent may have written it to the same entry when the chip reported it.
   */
  readonly select: (chip: HTMLElement, selected: boolean) => void;
  /** The selected state of the entry at the position of this chip; `undefined` when the entry has none. Reactive. */
  readonly getSelected: (chip: HTMLElement) => boolean | undefined;
  /** Takes the focus out of a chip, or its remove button, that is about to leave the page. */
  readonly takeFocus: (part: Element) => void;
}

/**
 * Provided by a Chip List to the chips it holds. A chip that finds it is not standalone: the list moves the focus
 * after a removal, so the chip tracks nothing.
 *
 * @internal
 */
export const CHIP_LIST_LINK_KEY: InjectionKey<ChipListLink> = Symbol('cck-chip-list-link');
