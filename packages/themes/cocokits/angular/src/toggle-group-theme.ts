import { Directive, forwardRef, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type ToggleGroupOptions = CocokitsThemeConfig['components']['toggle-group'];

/** The `variant` values of the cocokits theme. */
export type CckToggleGroupVariant = ToggleGroupOptions['variant']['values'][number];
/** The `size` values of the cocokits theme. */
export type CckToggleGroupSize = ToggleGroupOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type CckToggleGroupColor = ToggleGroupOptions['color']['values'][number];

/**
 * The cocokits theme options of the Toggle group. It sits on the same element as the base component
 * (`cck-toggle-group`) and provides the values to it; the base renders the `data-*` attributes on the root. `size`
 * and `color` exist to be inherited: a `cckToggle` that sets no `size` or `color` of its own takes the one of its
 * group. `variant` is the look of the group itself (outline buttons that touch with no box, or the Toggles in one
 * box); a `cckToggle` never reads it. Each option resolves in order: the input, then the `provideCckTheme` override, then the config default
 * (`joined` for `variant`, none for the others); `null` removes the attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-toggle-group variant="segmented" size="lg" color="info" aria-label="Text style">
 *   <button cckToggle value="bold">Bold</button>
 *   <button cckToggle value="italic">Italic</button>
 * </cck-toggle-group>
 * @cckPart root
 */
@Directive({
  selector: 'cck-toggle-group',
  host: {
    '[attr.variant]': 'null',
    '[attr.size]': 'null',
    '[attr.color]': 'null',
  },
  providers: [
    provideThemeOptions(
      'toggle-group',
      forwardRef(() => CckToggleGroupTheme),
      (theme: CckToggleGroupTheme) => ({ variant: theme.variant, size: theme.size, color: theme.color }),
    ),
  ],
})
export class CckToggleGroupTheme {
  /**
   * Look of the group: `joined` (default) is outline buttons that touch, `segmented` puts the Toggles in one box.
   */
  readonly variant = input<CckToggleGroupVariant | null>();
  /**
   * Size of the group box and of the Toggles that set none of their own.
   */
  readonly size = input<CckToggleGroupSize | null>();
  /**
   * Color family of the Toggles that set none of their own, rendered as `data-cck-color`.
   */
  readonly color = input<CckToggleGroupColor | null>();
}
