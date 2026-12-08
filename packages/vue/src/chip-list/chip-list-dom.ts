import { chipAnatomy } from '@cocokits/machines/chip';
import type { ChipListItem } from '@cocokits/machines/chip-list';

const { classes } = chipAnatomy;

/** The chips of a list, in document order: the direct children of the list root that are chips. */
export function getListChips(root: HTMLElement | null): HTMLElement[] {
  return [...(root?.children ?? [])].filter(
    (child): child is HTMLElement => child instanceof HTMLElement && child.classList.contains(classes.root),
  );
}

/** The position of a chip among the chips of its list. */
export function getChipPosition(chip: HTMLElement): number {
  return getListChips(chip.parentElement).indexOf(chip);
}

/** Whether the chip shows its remove button. */
export function hasRemoveButton(chip: HTMLElement): boolean {
  return chip.querySelector(`:scope > .${classes.remove}`) !== null;
}

/**
 * The facts of the chips as rendered, so the keys read what the user sees in both modes: a chip is removable while
 * its remove button shows, disabled with `data-disabled`, and selectable while its content is a toggle button.
 */
export function getRenderedEntries(root: HTMLElement | null): ChipListItem[] {
  return getListChips(root).map((chip) => {
    const content = chip.querySelector(`:scope > .${classes.contentWrapper}`);
    return {
      value: content?.textContent ?? '',
      removable: hasRemoveButton(chip),
      disabled: chip.hasAttribute('data-disabled'),
      selected: content?.tagName === 'BUTTON' ? content.getAttribute('aria-pressed') === 'true' : undefined,
    };
  });
}

/** Moves focus to the first enabled button of the chip at `position`: its toggle, else its remove button. */
export function focusChipAt(root: HTMLElement | null, position: number): void {
  getListChips(root).at(position)?.querySelector<HTMLElement>('button:not(:disabled)')?.focus();
}

/** The position of the chip whose remove button has the focus, or `-1`. */
export function getFocusedRemovePosition(root: HTMLElement | null): number {
  const active = root?.ownerDocument.activeElement;
  return getListChips(root).findIndex((chip) => chip.querySelector(`:scope > .${classes.remove}`) === active);
}

/** Warns in development that the written chips do not match the values in number. */
export function warnChipCount(values: number, chips: number): void {
  console.warn(
    `CocoKits: a Chip list has ${String(values)} values and ${String(chips)} chips. Write one chip per value, in the same order, and bind the value.`,
  );
}
