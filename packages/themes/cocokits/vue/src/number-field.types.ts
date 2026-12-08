import type { NumberFieldRootProps as BaseNumberFieldRootProps } from '@cocokits/vue/number-field';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type NumberFieldOptions = CocokitsThemeConfig['components']['number-field'];

/** The `size` values of the cocokits theme. */
export type NumberFieldSize = NumberFieldOptions['size']['values'][number];

/**
 * Props of the cocokits NumberFieldRoot. It renders the base NumberFieldRoot and supplies `size` to it, which renders
 * `data-size` on the root; the theme sizes the box, the text and the stepper icons from it. The option resolves as own
 * option, then the size of the `FormField` around it, then `ThemeProvider` override, then config default; `null`
 * removes the attribute. Native attributes and listeners fall through to the root.
 *
 * @example
 * <NumberFieldRoot v-model="quantity" size="lg">
 *   <NumberFieldInput aria-label="Quantity" />
 * </NumberFieldRoot>
 * @cckPart root
 */
export interface NumberFieldRootProps extends BaseNumberFieldRootProps {
  /**
   * Height, padding, text and stepper icons. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: NumberFieldSize | null | undefined;
}
