import { Directive, forwardRef, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type SkeletonOptions = CocokitsThemeConfig['components']['skeleton'];

/** The `shape` values of the cocokits theme. */
export type CckSkeletonShape = SkeletonOptions['shape']['values'][number];
/** The `animation` values of the cocokits theme. */
export type CckSkeletonAnimation = SkeletonOptions['animation']['values'][number];

/**
 * The cocokits theme options of the Skeleton. It sits on the same element as the base component
 * (`cck-skeleton`) and provides the values to it; the base renders the `data-*` attributes. Each option resolves
 * in order: the input, then the `provideCckTheme` override, then the config default; `null` removes the
 * attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * The size is yours: give the tag a class with a width and a height. Hide nothing else: the Skeleton is always
 * `aria-hidden`, so mark the loading region with `aria-busy` on your own container.
 *
 * @example
 * <cck-skeleton shape="circle" class="avatar-size" />
 * @cckPart root
 */
@Directive({
  selector: 'cck-skeleton',
  host: {
    '[attr.shape]': 'null',
    '[attr.animation]': 'null',
  },
  providers: [
    provideThemeOptions(
      'skeleton',
      forwardRef(() => CckSkeletonTheme),
      (theme: CckSkeletonTheme) => ({ shape: theme.shape, animation: theme.animation }),
    ),
  ],
})
export class CckSkeletonTheme {
  /**
   * The outline of the placeholder: a line of text, a block or a circle.
   */
  readonly shape = input<CckSkeletonShape | null>();
  /**
   * How the placeholder moves while it waits: it fades, a light band crosses it, or it stays still.
   */
  readonly animation = input<CckSkeletonAnimation | null>();
}
