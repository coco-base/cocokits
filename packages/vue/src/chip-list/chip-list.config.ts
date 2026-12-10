import { createComponentConfig } from '@cocokits/vue-core';

/**
 * The defaults of every Chip list below the provider. A prop of the `ChipList` wins over it, and it wins over the
 * app-wide `chipList` key. The keys mean the same as the props.
 */
export interface ChipListConfig {
  /**
   * Whether leaving the text box adds the text as a chip.
   *
   * @defaultValue false
   */
  readonly addOnBlur?: boolean | undefined;
  /**
   * Whether pasted text is split into chips.
   *
   * @defaultValue false
   */
  readonly addOnPaste?: boolean | undefined;
  /** The text or pattern that makes typed text a chip. When not set, only Enter adds. */
  readonly delimiter?: string | RegExp | undefined;
  /** The largest number of values the user can add. When not set, there is no limit. */
  readonly max?: number | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Chip list. */
    readonly chipList?: ChipListConfig | undefined;
  }
}

/** `delimiter` and `max` have no default: not set. */
const DEFAULTS: ChipListConfig = { addOnBlur: false, addOnPaste: false };

const chipList = createComponentConfig('chipList', DEFAULTS);

/**
 * Sets the defaults of every Chip list below the calling component. It merges over an outer call: the nearest value
 * of each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted lists).
 * @example
 * provideChipListConfig({ delimiter: ',', addOnPaste: true });
 */
export const provideChipListConfig = chipList.provideConfig;

/**
 * Resolves the config of one Chip list: its own values, the providers, the app-wide `chipList` key, the defaults.
 *
 * @internal
 */
export const useChipListConfig = chipList.useConfig;
