import type { AutocompleteRootProps } from './autocomplete.types';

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
