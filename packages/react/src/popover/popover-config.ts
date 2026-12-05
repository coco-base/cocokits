'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { PopoverConfig } from './popover-config.types';

/** The built-in config of a Popover. */
const POPOVER_DEFAULTS = { side: 'bottom', align: 'center' } satisfies PopoverConfig;

const { ConfigProvider, useConfig } = createComponentConfig('popover', POPOVER_DEFAULTS);

/**
 * Gives the {@link PopoverConfig} keys, as props, to the content of every Popover inside it. A provider inside another
 * one takes each key it leaves out from the one above. The props of `Popover.Content` win over it, and it wins over
 * the app-wide `popover` key of `ConfigProvider`. It renders no element.
 *
 * @example
 * <PopoverConfigProvider side="top" align="start">
 *   <Popover.Root>...</Popover.Root>
 * </PopoverConfigProvider>
 * @internal Not an anatomy part, so the API extraction skips it: the Configuration section of the page names it.
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const PopoverConfigProvider: ComponentConfigProvider<PopoverConfig> = ConfigProvider;

/** Reads the config of the Popover content being rendered. @internal */
export const usePopoverConfig: ComponentConfigTools<PopoverConfig, 'side' | 'align'>['useConfig'] = useConfig;
