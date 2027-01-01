import type { ToggleProps as BaseToggleProps } from '@cocokits/vue/toggle';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type ToggleOptions = CocokitsThemeConfig['components']['toggle'];

/** The `variant` values of the cocokits theme. */
export type ToggleVariant = ToggleOptions['variant']['values'][number];
/** The `color` values of the cocokits theme. */
export type ToggleColor = ToggleOptions['color']['values'][number];
/** The `size` values of the cocokits theme. */
export type ToggleSize = ToggleOptions['size']['values'][number];

/**
 * Props of the cocokits Toggle. It renders the base Toggle and supplies `variant`, `color` and `size` to it, which
 * render the `data-*` attributes. `color` and `size` resolve as own option, then the one of the `ToggleGroup` around
 * it, then `ThemeProvider` override, then config default; `variant` has no group value. `null` removes the
 * attribute. Bind the state with `v-model`; native attributes and listeners fall through to the base.
 *
 * @example
 * <Toggle v-model="bold" variant="basic" color="info" size="lg">Bold</Toggle>
 * @cckPart root
 */
export interface ToggleProps extends BaseToggleProps {
  /**
   * Look of the button: a bordered button, or no border and no fill at rest.
   */
  readonly variant?: ToggleVariant | null | undefined;
  /**
   * Color family of the pressed state, rendered as `data-cck-color`.
   */
  readonly color?: ToggleColor | null | undefined;
  /**
   * Height, padding and icon size.
   */
  readonly size?: ToggleSize | null | undefined;
}
