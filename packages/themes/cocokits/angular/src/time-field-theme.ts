import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { CckFormFieldTheme } from './form-field-theme';

type TimeFieldOptions = CocokitsThemeConfig['components']['time-field'];

/** The `size` values of the cocokits theme. */
export type CckTimeFieldSize = TimeFieldOptions['size']['values'][number];

/**
 * The cocokits theme options of the Time field. It sits on the same element as the base component
 * (`cck-time-field`) and provides the value to it; the base renders the `data-size` attribute on the root, and the
 * theme sizes the box and the segments from it. The option resolves in order: the input, then the `size` of the
 * `cck-form-field` around it, then the `provideCckTheme` override, then the config default; `null` removes the
 * attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-time-field size="lg" aria-label="Start" [(value)]="start" />
 * @cckPart root
 */
@Directive({
  selector: 'cck-time-field',
  host: {
    '[attr.size]': 'null',
  },
  providers: [
    provideThemeOptions(
      'time-field',
      forwardRef(() => CckTimeFieldTheme),
      (theme: CckTimeFieldTheme) => ({ size: theme._size }),
    ),
  ],
})
export class CckTimeFieldTheme {
  /**
   * Height, padding and text of the field.
   */
  readonly size = input<CckTimeFieldSize | null>();
  private readonly field = inject(CckFormFieldTheme, { optional: true });
  /** The size of the field: its own, else the one of its form field. @internal */
  readonly _size = computed(() => resolveInheritedValue(this.size(), this.field?.size()));
}
