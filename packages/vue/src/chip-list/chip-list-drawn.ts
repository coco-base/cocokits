import { h, type VNode } from 'vue';
import type { ChipListEntry, getChipListProps } from '@cocokits/machines/chip-list';
import { Chip } from '../chip';

/** The list is bound with a listener, so a press on a drawn chip only asks the list. */
const keepControlled = (): void => undefined;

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
        'onUpdate:selected': keepControlled,
      },
      () => chip.value,
    );
  });
}
