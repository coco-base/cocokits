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

/** Moves the focus to the text box, else to the root of a full list. A disabled root takes no focus. */
export function focusHome(input: HTMLElement | null, root: HTMLElement | null, options?: FocusOptions): void {
  if (input !== null) input.focus(options);
  // The handle of the list replaces `focus` of the root element, so the native one is called.
  else if (root?.hasAttribute('data-disabled') === false) HTMLElement.prototype.focus.call(root, options);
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
