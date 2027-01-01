import type { NumberFieldRootProps as BaseNumberFieldRootProps } from '@cocokits/vue/number-field';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type NumberFieldOptions = CocokitsThemeConfig['components']['number-field'];

/** The `size` values of the cocokits theme. */
export type NumberFieldSize = NumberFieldOptions['size']['values'][number];

/** The `stepperLayout` values of the cocokits theme. */
export type NumberFieldStepperLayout = NumberFieldOptions['stepperLayout']['values'][number];

/**
 * Props of the cocokits NumberFieldRoot. It renders the base NumberFieldRoot and supplies `size` and `stepperLayout` to it, which
 * render `data-size` and `data-stepper-layout` on the root; the theme sizes the box, the text and the stepper icons
 * from `size` and places the steppers from `stepperLayout`. `size` resolves as own option, then the size of the
 * `FormField` around it, then `ThemeProvider` override, then config default; `stepperLayout` skips the `FormField`.
 * `null` removes an attribute. Native attributes and listeners fall through to the root.
 *
 * @example
 * <NumberFieldRoot v-model="quantity" size="lg">
 *   <NumberFieldInput aria-label="Quantity" />
 * </NumberFieldRoot>
 * @cckPart root
 */
export interface NumberFieldRootProps extends BaseNumberFieldRootProps {
  /**
   * Height, padding and size of the stepper icons. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: NumberFieldSize | null | undefined;
  /**
   * Where the steppers sit: `split` around the input in DOM order (default), or `stacked`, Increment over Decrement at
   * the end of the field. Layout only; the behavior does not change.
   */
  readonly stepperLayout?: NumberFieldStepperLayout | null | undefined;
}
