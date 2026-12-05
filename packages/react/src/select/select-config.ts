'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { SelectConfig } from './select-config.types';

/** The built-in config of a Select; the type-to-find pause stays with the cdk's own default. */
const SELECT_DEFAULTS = { canSelectNullableOptions: false } satisfies SelectConfig;

const { ConfigProvider, useConfig } = createComponentConfig('select', SELECT_DEFAULTS);

/**
 * Gives the `SelectConfig` keys, as props, to every Select inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the Select win over it, and it wins over the app-wide `select` key of `ConfigProvider`.
 *
 * @example
 * <SelectConfigProvider typeaheadDebounceInterval={800}>
 *   <Select.Root>...</Select.Root>
 * </SelectConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const SelectConfigProvider: ComponentConfigProvider<SelectConfig> = ConfigProvider;

/** Reads the config of the Select being rendered. @internal */
export const useSelectConfig: ComponentConfigTools<SelectConfig, 'canSelectNullableOptions'>['useConfig'] = useConfig;
