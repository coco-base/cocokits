import { createComponentConfig } from '@cocokits/vue-core';
import { DEFAULT_SLIDER_LABELS, type SliderConfig } from '@cocokits/machines/slider';

export type { SliderConfig };

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Slider. */
    readonly slider?: SliderConfig | undefined;
  }
}

const slider = createComponentConfig('slider', { labels: DEFAULT_SLIDER_LABELS });

/**
 * Sets the defaults of every Slider below the calling component: the `labels`, one text at a time. It merges over
 * an outer call: the nearest value of each text wins. A prop of the `SliderRoot` wins over it, and it wins over the
 * app-wide `slider` key. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Sliders).
 * @example
 * provideSliderConfig({ labels: { minimum: 'From', maximum: 'To' } });
 */
export const provideSliderConfig = slider.provideConfig;

/**
 * Resolves the config of one Slider: its own values, the providers, the app-wide `slider` key, the defaults.
 *
 * @internal
 */
export const useSliderConfig = slider.useConfig;
