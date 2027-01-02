'use client';

import { DEFAULT_AUTOCOMPLETE_LABELS } from '@cocokits/machines/autocomplete';
import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { AutocompleteConfig } from '../autocomplete/autocomplete-config.types';

/** The built-in config of an Autocomplete. */
const AUTOCOMPLETE_DEFAULTS = {
  requireSelection: false,
  autoHighlight: false,
  labels: DEFAULT_AUTOCOMPLETE_LABELS,
} satisfies AutocompleteConfig;

const { ConfigProvider, useConfig } = createComponentConfig('autocomplete', AUTOCOMPLETE_DEFAULTS);

/**
 * Gives the `AutocompleteConfig` keys, as props, to every Autocomplete inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above, and `labels` merge one text at a time. The props of the Autocomplete win over it, and it wins over the app-wide `autocomplete` key of `ConfigProvider`.
 *
 * @example
 * <AutocompleteConfigProvider requireSelection labels={{ clear: 'Leeren' }}>
 *   <Autocomplete.Root>...</Autocomplete.Root>
 * </AutocompleteConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const AutocompleteConfigProvider: ComponentConfigProvider<AutocompleteConfig> = ConfigProvider;

/** Reads the config of the Autocomplete being rendered. @internal */
export const useAutocompleteConfig: ComponentConfigTools<
  AutocompleteConfig,
  'requireSelection' | 'autoHighlight' | 'labels'
>['useConfig'] = useConfig;
