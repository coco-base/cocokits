import { h, type VNode } from 'vue';
import type { ChipListEntry, getChipListProps } from '@cocokits/machines/chip-list';
import { isDevelopment } from '@cocokits/vue-core';
import { Chip } from '../chip';
import { getChipPosition, getListChips, warnChipCount } from './chip-list-dom';

/** The selected state of the entry that a chip shows; `undefined` for a text or an item without `selected`. */
export function getChipSelected(entries: readonly ChipListEntry[], chip: HTMLElement): boolean | undefined {
  const entry = entries[getChipPosition(chip)];
  return typeof entry === 'object' ? entry.selected : undefined;
}

/**
 * One chip per entry, tracked by position. The chips report to the list through its link, so they carry no handler
 * of their own.
 *
 * @internal
 * @param entries - The entries of the list.
 * @param chipOf - The machine's chip props of an entry.
 * @returns The chip vnodes.
 */
export function drawChips(
  entries: readonly ChipListEntry[],
  chipOf: ReturnType<typeof getChipListProps>['chip'],
): VNode[] {
  return entries.map((entry, index) => {
    const chip = chipOf(entry);
    return h(
      Chip,
      {
        key: index,
        removable: chip.removable,
        disabled: chip.disabled,
        selected: chip.selected,
      },
      () => chip.value,
    );
  });
}

/**
 * Development only: the check that written chips match the values in number, once. Call the result after a render has
 * settled.
 *
 * @internal
 * @param listElement - The root element of the list, once mounted.
 * @param valueCount - The number of values.
 * @returns A function that warns when the list held written chips and their number differs from the values.
 */
export function createChipCountWarning(
  listElement: () => HTMLElement | null,
  valueCount: () => number,
): (written: boolean) => void {
  let warned = false;
  return (written) => {
    if (!written || warned || !isDevelopment()) return;
    const chipCount = getListChips(listElement()).length;
    if (chipCount === valueCount()) return;
    warned = true;
    warnChipCount(valueCount(), chipCount);
  };
}
