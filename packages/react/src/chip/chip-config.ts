'use client';

import { chipLabels } from '@cocokits/machines/chip';
import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { ChipConfig } from './chip-config.types';

/** The built-in config of a Chip: the words of the machine. */
const CHIP_DEFAULTS = { labels: chipLabels } satisfies ChipConfig;

const { ConfigProvider, useConfig } = createComponentConfig('chip', CHIP_DEFAULTS);

/**
 * Gives the `ChipConfig` keys, as props, to every Chip inside it, the chips a Chip list draws included. It renders
 * no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above, and `labels` merge one word at a time. The props of the Chip win over it, and it wins over the app-wide `chip` key of `ConfigProvider`.
 *
 * @example
 * <ChipConfigProvider labels={{ remove: 'Entfernen' }}>
 *   <ChipList aria-label="Tags" />
 * </ChipConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const ChipConfigProvider: ComponentConfigProvider<ChipConfig> = ConfigProvider;

/** Reads the config of the Chip being rendered. @internal */
export const useChipConfig: ComponentConfigTools<ChipConfig, 'labels'>['useConfig'] = useConfig;
