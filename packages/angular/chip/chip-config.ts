import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { ChipLabels } from '@cocokits/machines/chip';

/**
 * The configuration of every Chip below the provider. Give it with `provideCckChipConfig()`, `CCK_CHIP_CONFIG` or the
 * `chip` key of `provideCckConfig()`. An input on a Chip wins over it, then the nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckChipConfig {
  /**
   * The words a Chip shows or announces. Give only the ones you change. The built-in word for `remove` is "Remove".
   */
  readonly labels?: Partial<ChipLabels> | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Chip, app-wide. */
    chip?: CckChipConfig | undefined;
  }
}

/**
 * The configuration of every Chip below the provider. A raw `useValue` is the whole config of this level; use `provideCckChipConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_CHIP_CONFIG, useValue: { labels: { remove: 'Delete' } } }]
 */
export const CCK_CHIP_CONFIG: InjectionToken<CckChipConfig | Signal<CckChipConfig>> = new InjectionToken<
  CckChipConfig | Signal<CckChipConfig>
>('CCK_CHIP_CONFIG');

/**
 * Gives the configuration to every Chip below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckChipConfig({ labels: { remove: 'Delete' } })]
 */
export function provideCckChipConfig(config: CckChipConfig | Signal<CckChipConfig>): Provider {
  return provideComponentConfig(CCK_CHIP_CONFIG, config);
}
