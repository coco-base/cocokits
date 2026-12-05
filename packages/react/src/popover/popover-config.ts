'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { PopoverConfig } from './popover-config.types';

/** The built-in config of a Popover. */
const POPOVER_DEFAULTS = { side: 'bottom', align: 'center' } satisfies PopoverConfig;

const { ConfigProvider, useConfig } = createComponentConfig('popover', POPOVER_DEFAULTS);

/**
 * Gives the `PopoverConfig` keys, as props, to every Popover inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the Popover win over it, and it wins over the app-wide `popover` key of `ConfigProvider`.
 *
 * @example
 * <PopoverConfigProvider side="top" align="start">
 *   <Popover.Root>...</Popover.Root>
 * </PopoverConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const PopoverConfigProvider: ComponentConfigProvider<PopoverConfig> = ConfigProvider;

/** Reads the config of the Popover content being rendered. @internal */
export const usePopoverConfig: ComponentConfigTools<PopoverConfig, 'side' | 'align'>['useConfig'] = useConfig;
