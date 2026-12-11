import type { SliderRootProps as BaseSliderRootProps } from '@cocokits/vue/slider';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type SliderOptions = CocokitsThemeConfig['components']['slider'];

/** The `size` values of the cocokits theme. */
export type SliderSize = SliderOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type SliderColor = SliderOptions['color']['values'][number];

/**
 * Props of the cocokits SliderRoot. It renders the base SliderRoot and supplies `size` and `color` to it, which
 * renders the `data-*` attributes on the root. Each option resolves as own option, then `ThemeProvider` override,
 * then config default; `null` removes the attribute. Bind the value with `v-model`; native attributes and
 * listeners fall through to the base.
 *
 * @example
 * <SliderRoot v-model="volume" size="lg" color="success" aria-label="Volume">
 *   <SliderTrack>
 *     <SliderRange />
 *     <SliderThumb />
 *   </SliderTrack>
 * </SliderRoot>
 *
 * @cckPart root
 */
export interface SliderRootProps extends BaseSliderRootProps {
  /**
   * Size of the track and the thumb.
   */
  readonly size?: SliderSize | null | undefined;
  /**
   * Color family of the filled range, rendered as `data-cck-color`.
   */
  readonly color?: SliderColor | null | undefined;
}
