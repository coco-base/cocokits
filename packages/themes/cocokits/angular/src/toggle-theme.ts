import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { CckToggleGroupTheme } from './toggle-group-theme';

type ToggleOptions = CocokitsThemeConfig['components']['toggle'];

/** The `variant` values of the cocokits theme. */
export type CckToggleVariant = ToggleOptions['variant']['values'][number];
/** The `color` values of the cocokits theme. */
export type CckToggleColor = ToggleOptions['color']['values'][number];
/** The `size` values of the cocokits theme. */
export type CckToggleSize = ToggleOptions['size']['values'][number];

/**
 * The cocokits theme options of the Toggle. It sits on the same element as the base directive (`button[cckToggle]`)
 * and provides the values to it; the base renders the `data-*` attributes. `color` and `size` resolve in order: the
 * input, then the one of the `cck-toggle-group` around it, then the `provideCckTheme` override, then the config
 * default; `variant` has no group value. `null` removes the attribute. The theme needs `provideCckTheme`; without it
 * no theme attribute renders.
 *
 * @example
 * <button cckToggle variant="basic" color="info" size="lg">Bold</button>
 * @cckPart root
 */
@Directive({
  selector: 'button[cckToggle]',
  host: {
    '[attr.variant]': 'null',
    '[attr.color]': 'null',
    '[attr.size]': 'null',
  },
  providers: [
    provideThemeOptions(
      'toggle',
      forwardRef(() => CckToggleTheme),
      (theme: CckToggleTheme) => ({ variant: theme.variant, color: theme._color, size: theme._size }),
    ),
  ],
})
export class CckToggleTheme {
  /**
   * Look of the button: a bordered button, or no border and no fill at rest.
   */
  readonly variant = input<CckToggleVariant | null>();
  /**
   * Color family of the pressed state, rendered as `data-cck-color`.
   */
  readonly color = input<CckToggleColor | null>();
  /**
   * Height, padding and icon size.
   */
  readonly size = input<CckToggleSize | null>();
  private readonly group = inject(CckToggleGroupTheme, { optional: true });
  /** The color of the Toggle: its own, else the one of its group. @internal */
  readonly _color = computed(() => resolveInheritedValue(this.color(), this.group?.color()));
  /** The size of the Toggle: its own, else the one of its group. @internal */
  readonly _size = computed(() => resolveInheritedValue(this.size(), this.group?.size()));
}
