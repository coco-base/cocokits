import { chipLabels, type ChipLabels } from '@cocokits/machines/chip';
import { createComponentConfig } from '@cocokits/vue-core';

/**
 * The defaults of every Chip below the provider, the chips a Chip list draws included. A prop of the `Chip` wins over
 * it, and it wins over the app-wide `chip` key.
 */
export interface ChipConfig {
  /**
   * The words of the chip. `labels` merge one word at a time.
   *
   * @defaultValue { remove: 'Remove' }
   */
  readonly labels?: Partial<ChipLabels> | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Chip. */
    readonly chip?: ChipConfig | undefined;
  }
}

const DEFAULTS: ChipConfig = { labels: chipLabels };

const chip = createComponentConfig('chip', DEFAULTS);

/**
 * Sets the defaults of every Chip below the calling component. It merges over an outer call: the nearest value of
 * each key wins, and `labels` merge one word at a time. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted chips).
 * @example
 * provideChipConfig({ labels: { remove: 'Entfernen' } });
 */
export const provideChipConfig = chip.provideConfig;

/**
 * Resolves the config of one Chip: its own values, the providers, the app-wide `chip` key, the defaults.
 *
 * @internal
 */
export const useChipConfig = chip.useConfig;
