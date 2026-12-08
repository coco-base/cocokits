import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { CckFormFieldTheme } from './form-field-theme';

type DateFieldOptions = CocokitsThemeConfig['components']['date-field'];

/** The `size` values of the cocokits theme. */
export type CckDateFieldSize = DateFieldOptions['size']['values'][number];

/**
 * The cocokits theme options of the Date field. It sits on the same element as the base component
 * (`cck-date-field`) and provides the value to it; the base renders the `data-size` attribute on the root, and the
 * theme sizes the box and the segments from it. The option resolves in order: the input, then the `size` of the
 * `cck-form-field` around it, then the `provideCckTheme` override, then the config default; `null` removes the
 * attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-date-field size="lg" aria-label="Birthday" [(value)]="birthday" />
 * @cckPart root
 */
@Directive({
  selector: 'cck-date-field',
  host: {
    '[attr.size]': 'null',
  },
  providers: [
    provideThemeOptions(
      'date-field',
      forwardRef(() => CckDateFieldTheme),
      (theme: CckDateFieldTheme) => ({ size: theme._size }),
    ),
  ],
})
export class CckDateFieldTheme {
  /**
   * Height, padding and text of the field.
   */
  readonly size = input<CckDateFieldSize | null>();
  private readonly field = inject(CckFormFieldTheme, { optional: true });
  /** The size of the field: its own, else the one of its form field. @internal */
  readonly _size = computed(() => resolveInheritedValue(this.size(), this.field?.size()));
}
