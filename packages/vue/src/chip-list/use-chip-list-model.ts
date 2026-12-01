import type { ModelRef } from 'vue';
import { useDefaultModel } from '../internal/use-default-model';
import type { ChipListEntry, ChipListProps } from './chip-list.types';

/**
 * The entries of a chip list of `T`, read and written as entries of any type: the list renders and changes each entry
 * as a string or an item, and `T` only types the public props and the event.
 *
 * @internal
 * @param props - The props of the list.
 * @param start - The start entries of a list whose `v-model` is not bound.
 * @returns The model of `modelValue`.
 */
export function useChipListModel<T extends ChipListEntry>(
  props: Readonly<ChipListProps<T>>,
  start: readonly ChipListEntry[],
): ModelRef<readonly ChipListEntry[] | undefined> {
  return useDefaultModel<ChipListProps<ChipListEntry>, 'modelValue'>(props, 'modelValue', start);
}
