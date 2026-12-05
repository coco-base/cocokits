'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { TabsConfig } from './tabs-config.types';

/** The built-in config of the Tabs. */
const TABS_DEFAULTS = { activationMode: 'automatic', forceMount: false } satisfies TabsConfig;

const { ConfigProvider, useConfig } = createComponentConfig('tabs', TABS_DEFAULTS);

/**
 * Gives the {@link TabsConfig} keys, as props, to every Tabs inside it. A provider inside another one takes each key
 * it leaves out from the one above. The props of the parts win over it, and it wins over the app-wide `tabs` key of
 * `ConfigProvider`. It renders no element.
 *
 * @example
 * <TabsConfigProvider activationMode="manual">
 *   <Tabs.Root>...</Tabs.Root>
 * </TabsConfigProvider>
 * @internal Not an anatomy part, so the API extraction skips it: the Configuration section of the page names it.
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const TabsConfigProvider: ComponentConfigProvider<TabsConfig> = ConfigProvider;

/** Reads the config of the Tabs part being rendered. @internal */
export const useTabsConfig: ComponentConfigTools<TabsConfig, 'activationMode' | 'forceMount'>['useConfig'] = useConfig;
