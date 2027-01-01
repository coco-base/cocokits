import { DEFAULT_AUTOCOMPLETE_LABELS } from '@cocokits/machines/autocomplete';
import { createComponentConfig } from '@cocokits/vue-core';
import type { AutocompleteRootProps } from '../autocomplete/autocomplete.types';

/**
 * The defaults of every Autocomplete below the provider. A value on an `AutocompleteRoot` wins over it, and it wins
 * over the app-wide `autocomplete` key. The keys are props of `AutocompleteRoot` and mean the same there.
 */
export type AutocompleteConfig = Pick<
  AutocompleteRootProps<string, false, boolean>,
  'requireSelection' | 'autoHighlight' | 'labels' | 'optionConfig'
>;

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Autocomplete. */
    readonly autocomplete?: AutocompleteConfig | undefined;
  }
}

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
