import type { SliderRootProps } from './slider.types';

/**
 * The config of the Slider: the defaults that every Slider below a provider takes for the props it does not set.
 * The key is a prop of `Slider.Root` and means the same there. A text you leave out keeps its default.
 */
export type SliderConfig = Pick<SliderRootProps, 'labels'>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Slider, as the app-wide `slider` key. */
    readonly slider?: SliderConfig | undefined;
  }
}
