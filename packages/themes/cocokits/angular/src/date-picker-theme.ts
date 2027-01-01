import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { CckFormFieldTheme } from './form-field-theme';

type DatePickerOptions = CocokitsThemeConfig['components']['date-picker'];

/** The `size` values of the cocokits theme. */
export type CckDatePickerSize = DatePickerOptions['size']['values'][number];

/**
 * The cocokits theme options of the Date picker and the Date range picker. It sits on the same element as the base
 * component (`cck-date-picker` or `cck-date-range-picker`) and provides the value to it; the base renders the
 * `data-size` attribute on the root, and the theme sizes the box, the segments and the trigger from it. The option
 * resolves in order: the input, then the `size` of the `cck-form-field` around it, then the `provideCckTheme`
 * override, then the config default; `null` removes the attribute. The theme also names the icon of the trigger
 * (`calendar`); an icon you write in `ng-template[cckDatePickerTriggerIcon]` wins. The theme needs `provideCckTheme`;
 * without it no theme attribute renders.
 *
 * @example
 * <cck-date-picker size="lg" aria-label="Birthday" [(value)]="birthday" />
 * @cckPart root
 */
@Directive({
  selector: 'cck-date-picker, cck-date-range-picker',
  host: {
    '[attr.size]': 'null',
  },
  providers: [
    provideThemeOptions(
      'date-picker',
      forwardRef(() => CckDatePickerTheme),
      (theme: CckDatePickerTheme) => ({ size: theme._size }),
    ),
  ],
})
export class CckDatePickerTheme {
  /**
   * Height, padding and icon size of the picker.
   */
  readonly size = input<CckDatePickerSize | null>();
  private readonly field = inject(CckFormFieldTheme, { optional: true });
  /** The size of the picker: its own, else the one of its form field. @internal */
  readonly _size = computed(() => resolveInheritedValue(this.size(), this.field?.size()));
}
