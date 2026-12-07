import { Directive, forwardRef, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type SliderOptions = CocokitsThemeConfig['components']['slider'];

/** The `size` values of the cocokits theme. */
export type CckSliderSize = SliderOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type CckSliderColor = SliderOptions['color']['values'][number];

/**
 * The cocokits theme options of the Slider. It sits on the same element as the base component
 * (`cck-slider`) and provides the values to it; the base renders the `data-*` attributes on the root.
 * Each option resolves in order: the input, then the `provideCckTheme` override, then the config
 * default; `null` removes the attribute. The theme needs `provideCckTheme`; without it no theme
 * attribute renders.
 *
 * @example
 * <cck-slider size="lg" color="success" aria-label="Volume">
 *   <input cckSliderThumb />
 * </cck-slider>
 * @cckPart root
 */
@Directive({
  selector: 'cck-slider',
  host: {
    '[attr.size]': 'null',
    '[attr.color]': 'null',
  },
  providers: [
    provideThemeOptions(
      'slider',
      forwardRef(() => CckSliderTheme),
      (theme: CckSliderTheme) => ({
        size: theme.size,
        color: theme.color,
      }),
    ),
  ],
})
export class CckSliderTheme {
  /**
   * Size of the track and the thumb.
   */
  readonly size = input<CckSliderSize | null>();
  /**
   * Color family of the filled range, rendered as `data-cck-color`.
   */
  readonly color = input<CckSliderColor | null>();
}
