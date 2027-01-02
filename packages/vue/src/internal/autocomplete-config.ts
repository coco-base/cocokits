import { DEFAULT_AUTOCOMPLETE_LABELS } from '@cocokits/machines/autocomplete';
import { createComponentConfig } from '@cocokits/vue-core';
import type { AutocompleteConfig } from '../autocomplete/autocomplete.config';

const DEFAULTS = {
  requireSelection: false,
  autoHighlight: false,
  labels: DEFAULT_AUTOCOMPLETE_LABELS,
} satisfies AutocompleteConfig;

const autocomplete = createComponentConfig('autocomplete', DEFAULTS);

/**
 * Sets the defaults of every Autocomplete below the calling component. It merges over an outer call: the nearest value
 * of each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Autocompletes).
 * @example
 * provideAutocompleteConfig({ requireSelection: true, labels: { clear: 'Leeren' } });
 */
export const provideAutocompleteConfig = autocomplete.provideConfig;

/**
 * Resolves the config of one Autocomplete: its own values, the providers, the app-wide `autocomplete` key, the defaults.
 *
 * @internal
 */
export const useAutocompleteConfig = autocomplete.useConfig;
