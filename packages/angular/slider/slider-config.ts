import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { SliderConfig } from '@cocokits/machines/slider';

/**
 * The configuration of every Slider below the provider. Give it with `provideCckSliderConfig()`, `CCK_SLIDER_CONFIG` or the `slider` key of `provideCckConfig()`.
 *
 * @remarks The `labels` input of a Slider wins over it, then the nearest provider, then the app-wide key, then the built-in texts. `labels` merges one text at a time.
 */
export type CckSliderConfig = Pick<SliderConfig, 'labels'>;

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Slider, app-wide. */
    slider?: CckSliderConfig | undefined;
  }
}

/**
 * The configuration of every Slider below the provider. A raw `useValue` is the whole config of this level; use `provideCckSliderConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_SLIDER_CONFIG, useValue: { labels: { minimum: 'Lowest' } } }]
 */
export const CCK_SLIDER_CONFIG: InjectionToken<CckSliderConfig | Signal<CckSliderConfig>> = new InjectionToken<
  CckSliderConfig | Signal<CckSliderConfig>
>('CCK_SLIDER_CONFIG');

/**
 * Gives the configuration to every Slider below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckSliderConfig({ labels: { minimum: 'Lowest', maximum: 'Highest' } })]
 */
export function provideCckSliderConfig(config: CckSliderConfig | Signal<CckSliderConfig>): Provider {
  return provideComponentConfig(CCK_SLIDER_CONFIG, config);
}
