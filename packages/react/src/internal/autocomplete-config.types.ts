import type { AutocompleteRootProps } from '../autocomplete/autocomplete.types';

/**
 * The config of the Autocomplete: the defaults that every Autocomplete below a provider takes for the props it does
 * not set. The keys are props of `Autocomplete.Root` and mean the same there.
 */
export type AutocompleteConfig = Pick<
  AutocompleteRootProps<string, false, boolean>,
  'requireSelection' | 'autoHighlight' | 'labels' | 'optionConfig'
>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Autocomplete, as the app-wide `autocomplete` key. */
    readonly autocomplete?: AutocompleteConfig | undefined;
  }
}
