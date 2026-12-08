import { InjectionToken, numberAttribute, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';

/**
 * The configuration of every Chip list below the provider. Give it with `provideCckChipListConfig()`, `CCK_CHIP_LIST_CONFIG` or the
 * `chipList` key of `provideCckConfig()`. An input on a Chip list wins over it, then the nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckChipListConfig {
  /**
   * Whether leaving the text box adds the text as a chip.
   * @defaultValue false
   */
  readonly addOnBlur?: boolean | undefined;
  /**
   * Whether pasted text is split into chips.
   * @defaultValue false
   */
  readonly addOnPaste?: boolean | undefined;
  /**
   * The text that, when typed or pasted, ends a chip. When not set, only Enter adds a chip.
   */
  readonly delimiter?: string | RegExp | undefined;
  /**
   * The largest number of values the user may add. When not set, there is no limit.
   */
  readonly max?: number | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Chip list, app-wide. */
    chipList?: CckChipListConfig | undefined;
  }
}

/**
 * The configuration of every Chip list below the provider. A raw `useValue` is the whole config of this level; use `provideCckChipListConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_CHIP_LIST_CONFIG, useValue: { delimiter: ',' } }]
 */
export const CCK_CHIP_LIST_CONFIG: InjectionToken<CckChipListConfig | Signal<CckChipListConfig>> = new InjectionToken<
  CckChipListConfig | Signal<CckChipListConfig>
>('CCK_CHIP_LIST_CONFIG');

/**
 * Gives the configuration to every Chip list below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckChipListConfig({ delimiter: ',', addOnPaste: true })]
 */
export function provideCckChipListConfig(config: CckChipListConfig | Signal<CckChipListConfig>): Provider {
  return provideComponentConfig(CCK_CHIP_LIST_CONFIG, config);
}

/** Reads `max` as a number; anything else (not set, `null`, text, or the `max` Signal Forms offers) is no limit. */
export function maxOf(value: unknown): number | undefined {
  const max = numberAttribute(value, Number.NaN);
  return Number.isNaN(max) ? undefined : max;
}
