'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { ToggleGroupConfig } from './toggle-group-config.types';

/** The built-in config of the Toggle group. */
const TOGGLE_GROUP_DEFAULTS = { disallowEmpty: false } satisfies ToggleGroupConfig;

const { ConfigProvider, useConfig } = createComponentConfig('toggleGroup', TOGGLE_GROUP_DEFAULTS);

/**
 * Gives the `ToggleGroupConfig` keys, as props, to every ToggleGroup inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the ToggleGroup win over it, and it wins over the app-wide `toggleGroup` key of `ConfigProvider`.
 *
 * @example
 * <ToggleGroupConfigProvider disallowEmpty>
 *   <ToggleGroup aria-label="View">...</ToggleGroup>
 * </ToggleGroupConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const ToggleGroupConfigProvider: ComponentConfigProvider<ToggleGroupConfig> = ConfigProvider;

/** Reads the config of the ToggleGroup being rendered. @internal */
export const useToggleGroupConfig: ComponentConfigTools<ToggleGroupConfig, 'disallowEmpty'>['useConfig'] = useConfig;
