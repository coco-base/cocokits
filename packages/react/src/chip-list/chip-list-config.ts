'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { ChipListConfig } from './chip-list-config.types';

/** The built-in config of a Chip list; `delimiter` and `max` have no default: not set. */
const CHIP_LIST_DEFAULTS = { addOnBlur: false, addOnPaste: false } satisfies ChipListConfig;

const { ConfigProvider, useConfig } = createComponentConfig('chipList', CHIP_LIST_DEFAULTS);

/**
 * Gives the `ChipListConfig` keys, as props, to every Chip list inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the Chip list win over it, and it wins over the app-wide `chipList` key of `ConfigProvider`.
 *
 * @example
 * <ChipListConfigProvider delimiter="," addOnPaste>
 *   <ChipList aria-label="Tags" />
 * </ChipListConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const ChipListConfigProvider: ComponentConfigProvider<ChipListConfig> = ConfigProvider;

/** Reads the config of the Chip list being rendered. @internal */
export const useChipListConfig: ComponentConfigTools<ChipListConfig, 'addOnBlur' | 'addOnPaste'>['useConfig'] =
  useConfig;
