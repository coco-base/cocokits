import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { CckFormFieldTheme } from './form-field-theme';

type NumberFieldOptions = CocokitsThemeConfig['components']['number-field'];

/** The `size` values of the cocokits theme. */
export type CckNumberFieldSize = NumberFieldOptions['size']['values'][number];

/** The `stepperLayout` values of the cocokits theme. */
export type CckNumberFieldStepperLayout = NumberFieldOptions['stepperLayout']['values'][number];

/**
 * The cocokits theme options of the Number field. It sits on the same element as the base component
 * (`cck-number-field`) and provides the value to it; the base renders the `data-size` and `data-stepper-layout`
 * attributes on the root, and the theme sizes the box, the text and the stepper icons from `size` and places the
 * steppers from `stepperLayout` (`split` around the input, or `stacked` at the end of the field). Each option
 * resolves in order: the input, then (`size` only) the `size` of the `cck-form-field` around it, then the
 * `provideCckTheme` override, then the config default; `null` removes the attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-number-field size="lg" stepperLayout="stacked" [(value)]="quantity"><input cckNumberFieldInput aria-label="Quantity" /></cck-number-field>
 * @cckPart root
 */
@Directive({
  selector: 'cck-number-field',
  host: {
    '[attr.size]': 'null',
    '[attr.stepperlayout]': 'null',
  },
  providers: [
    provideThemeOptions(
      'number-field',
      forwardRef(() => CckNumberFieldTheme),
      (theme: CckNumberFieldTheme) => ({ size: theme._size, stepperLayout: theme.stepperLayout }),
    ),
  ],
})
export class CckNumberFieldTheme {
  /**
   * Height, padding and size of the stepper icons.
   */
  readonly size = input<CckNumberFieldSize | null>();
  /**
   * Where the steppers sit: `split` around the input, or `stacked`, Increment over Decrement, at the end of the field.
   */
  readonly stepperLayout = input<CckNumberFieldStepperLayout | null>();
  private readonly field = inject(CckFormFieldTheme, { optional: true });
  /** The size of the field: its own, else the one of its form field. @internal */
  readonly _size = computed(() => resolveInheritedValue(this.size(), this.field?.size()));
}
