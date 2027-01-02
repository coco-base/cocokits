'use client';

import { createContext, type Context, type KeyboardEvent } from 'react';

/**
 * What a Chip list gives the chips inside it, written or drawn by the list. The chips are found by position: the
 * nth chip, a direct child of the list root, is the chip of the nth value. Internal: not public API.
 */
export interface ChipListLink {
  /** Whether the list disables every chip (it is disabled or read-only). */
  readonly disabled: boolean;
  /** Removes the entry at the position of this chip, after the chip has reported its own removal. */
  readonly remove: (chip: HTMLElement) => void;
  /** Flips the selected state of the entry at the position of this chip, after the chip has reported it. */
  readonly toggle: (chip: HTMLElement, event: Event | null) => void;
  /**
   * The selected state of the entry at the position of this chip; `undefined` when the entry is not selectable. It is
   * a new function only when the list has a new value.
   */
  readonly getSelected: (chip: HTMLElement) => boolean | undefined;
  /**
   * Called when a chip comes or goes, because each chip after it then has another entry. It makes the chips render, so
   * that they read their entries again. `undefined` when the list draws the chips itself.
   */
  readonly onChipsChange: (() => void) | undefined;
  /** Handles Backspace and Delete on a button of this chip. */
  readonly keyDown: (chip: HTMLElement, event: KeyboardEvent<HTMLElement>) => void;
}

/**
 * Tells a Chip that a ChipList holds it, and gives it the list's link. Such a chip never moves focus when it
 * leaves: the list owns the target.
 */
export const ChipListContext: Context<ChipListLink | null> = createContext<ChipListLink | null>(null);
