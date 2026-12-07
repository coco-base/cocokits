import { Directive, forwardRef, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type ProgressOptions = CocokitsThemeConfig['components']['progress'];

/** The `shape` values of the cocokits theme. */
export type CckProgressShape = ProgressOptions['shape']['values'][number];
/** The `size` values of the cocokits theme. */
export type CckProgressSize = ProgressOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type CckProgressColor = ProgressOptions['color']['values'][number];
/** The `animation` values of the cocokits theme. */
export type CckProgressAnimation = ProgressOptions['animation']['values'][number];
/** The `speed` values of the cocokits theme. */
export type CckProgressSpeed = ProgressOptions['speed']['values'][number];

/**
 * The cocokits theme options of the Progress. It sits on the same element as the base component
 * (`cck-progress`) and provides the values to it; the base renders the `data-*` attributes on the five parts.
 * Each option resolves in order: the input, then the `provideCckTheme` override, then the config default;
 * `null` removes the attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-progress [value]="40" shape="circle" size="lg" color="success" aria-label="Upload"></cck-progress>
 * @cckPart root
 */
@Directive({
  selector: 'cck-progress',
  host: {
    '[attr.shape]': 'null',
    '[attr.size]': 'null',
    '[attr.color]': 'null',
    '[attr.animation]': 'null',
    '[attr.speed]': 'null',
  },
  providers: [
    provideThemeOptions(
      'progress',
      forwardRef(() => CckProgressTheme),
      (theme: CckProgressTheme) => ({
        shape: theme.shape,
        size: theme.size,
        color: theme.color,
        animation: theme.animation,
        speed: theme.speed,
      }),
    ),
  ],
})
export class CckProgressTheme {
  /**
   * Draws the progress as a bar or as a ring; a ring without a value is a spinner.
   */
  readonly shape = input<CckProgressShape | null>();
  /**
   * Thickness of the bar, or diameter and thickness of the ring.
   */
  readonly size = input<CckProgressSize | null>();
  /**
   * Color family of the done part, rendered as `data-cck-color`.
   */
  readonly color = input<CckProgressColor | null>();
  /**
   * How a progress without a value moves: at one pace, stretching while it moves, or fading in place.
   */
  readonly animation = input<CckProgressAnimation | null>();
  /**
   * Pace of the movement of a progress without a value.
   */
  readonly speed = input<CckProgressSpeed | null>();
}
