import type { SelectRootProps } from './select.types';

/**
 * The config of the Select: the defaults that every Select below a provider takes for the props it does not set. The
 * keys are props of `Select.Root` and mean the same there.
 */
export type SelectConfig = Pick<SelectRootProps, 'typeaheadDebounceInterval' | 'canSelectNullableOptions'>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Select, as the app-wide `select` key. */
    readonly select?: SelectConfig | undefined;
  }
}
