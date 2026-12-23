import type { ToggleGroupProps as BaseToggleGroupProps } from '@cocokits/vue/toggle-group';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type ToggleGroupOptions = CocokitsThemeConfig['components']['toggle-group'];

/** The `variant` values of the cocokits theme. */
export type ToggleGroupVariant = ToggleGroupOptions['variant']['values'][number];
/** The `size` values of the cocokits theme. */
export type ToggleGroupSize = ToggleGroupOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type ToggleGroupColor = ToggleGroupOptions['color']['values'][number];

/**
 * Props of the cocokits ToggleGroup. It renders the base ToggleGroup and supplies `variant`, `size` and `color` to it, which
 * render the `data-*` attributes on the root. `size` and `color` exist to be inherited: a `Toggle` that sets none of its own
 * takes the one of its group. Each option resolves as own option, then `ThemeProvider` override, then config default
 * (`segmented` for `variant`, none for the others); `null` removes the attribute. Bind the value with `v-model`; native attributes and listeners fall through
 * to the base.
 *
 * @typeParam T - The type of the value of one Toggle. The default is `string`.
 * @typeParam M - The type of `multiple`. The default is `false`.
 *
 * @example
 * <ToggleGroup v-model="styles" multiple size="lg" color="info" aria-label="Text style">
 *   <Toggle value="bold">Bold</Toggle>
 *   <Toggle value="italic">Italic</Toggle>
 * </ToggleGroup>
 * @cckPart root
 */
export interface ToggleGroupProps<T extends string = string, M extends boolean = false> extends BaseToggleGroupProps<
  T,
  M
> {
  /**
   * Look of the group, rendered as `data-variant`: `segmented` (default) puts the Toggles in one box, `joined` makes
   * outline buttons that touch with no box. A Toggle does not inherit it.
   */
  readonly variant?: ToggleGroupVariant | null | undefined;
  /**
   * Size of the group box and of the Toggles that set none of their own.
   */
  readonly size?: ToggleGroupSize | null | undefined;
  /**
   * Color family of the Toggles that set none of their own, rendered as `data-cck-color`.
   */
  readonly color?: ToggleGroupColor | null | undefined;
}
