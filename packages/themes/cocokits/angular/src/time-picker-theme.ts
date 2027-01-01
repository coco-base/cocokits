import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { CckFormFieldTheme } from './form-field-theme';

type TimePickerOptions = CocokitsThemeConfig['components']['time-picker'];

/** The `size` values of the cocokits theme. */
export type CckTimePickerSize = TimePickerOptions['size']['values'][number];
/** The `indicator` values of the cocokits theme. */
export type CckTimePickerIndicator = TimePickerOptions['indicator']['values'][number];

/**
 * The cocokits theme options of the Time picker. It sits on the same element as the base component
 * (`cck-time-picker`) and provides the values to it; the base renders `data-size` on the root, and the theme sizes the
 * box and the segments from it, and `data-indicator` on the list. Each option resolves in order: the input, then (for
 * `size`) the `size` of the `cck-form-field` around it, then the `provideCckTheme` override, then the config default;
 * `null` removes the attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-time-picker size="lg" aria-label="Start" [(value)]="start" />
 * @cckPart root
 */
@Directive({
  selector: 'cck-time-picker',
  host: {
    '[attr.size]': 'null',
    '[attr.indicator]': 'null',
  },
  providers: [
    provideThemeOptions(
      'time-picker',
      forwardRef(() => CckTimePickerTheme),
      (theme: CckTimePickerTheme) => ({ size: theme._size, indicator: theme.indicator }),
    ),
  ],
})
export class CckTimePickerTheme {
  /**
   * Height, padding and icon size of the box.
   */
  readonly size = input<CckTimePickerSize | null>();
  /**
   * Mark of the selected time, rendered on the list: a check after the text, or none.
   */
  readonly indicator = input<CckTimePickerIndicator | null>();
  private readonly field = inject(CckFormFieldTheme, { optional: true });
  /** The size of the box: its own, else the one of its form field. @internal */
  readonly _size = computed(() => resolveInheritedValue(this.size(), this.field?.size()));
}
