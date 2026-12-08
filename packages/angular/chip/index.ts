import { CckChip } from './chip';

export { CCK_CHIP_LIST_ITEM, CckChip } from './chip';
export type { CckChipListLink } from './chip';
export { CCK_CHIP_CONFIG, provideCckChipConfig } from './chip-config';
export type { CckChipConfig } from './chip-config';
export type { ChipLabels } from '@cocokits/machines/chip';

/**
 * Everything you need to write a Chip in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckChipImports]
 */
export const CckChipImports = [CckChip] as const;
