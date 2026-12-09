import { CckChipList } from './chip-list';

export { CckChipList } from './chip-list';
export { CCK_CHIP_LIST_CONFIG, provideCckChipListConfig } from './chip-list-config';
export type { CckChipListConfig } from './chip-list-config';
export type {
  ChipListChangeDetails,
  ChipListChangeReason,
  ChipListEntry,
  ChipListItem,
  ChipListValue,
} from './chip-list';

/**
 * Everything you need to write a Chip list in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckChipListImports]
 */
export const CckChipListImports = [CckChipList] as const;
