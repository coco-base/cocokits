import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { CckFormFieldTheme } from './form-field-theme';

type AutocompleteOptions = CocokitsThemeConfig['components']['autocomplete'];

/** The `size` values of the cocokits theme. */
export type CckAutocompleteSize = AutocompleteOptions['size']['values'][number];
/** The `indicator` values of the cocokits theme. */
export type CckAutocompleteIndicator = AutocompleteOptions['indicator']['values'][number];

/**
 * The cocokits theme options of the Autocomplete input. It sits on the same element as the base component
 * (`input[cckAutocomplete]`) and provides the value to it; the base renders `data-size` on the input. The option
 * resolves in order: the input, then the `size` of the `cck-form-field` around it, then the `provideCckTheme`
 * override, then the config default; `null` removes the attribute. The theme needs `provideCckTheme`; without it no
 * theme attribute renders.
 *
 * @example
 * <input [cckAutocomplete]="auto" size="lg" aria-label="Fruit" />
 * @cckPart input
 */
@Directive({
  selector: 'input[cckAutocomplete]',
  host: {
    '[attr.size]': 'null',
  },
  providers: [
    provideThemeOptions(
      'autocomplete',
      forwardRef(() => CckAutocompleteTheme),
      (theme: CckAutocompleteTheme) => ({ size: theme._size }),
    ),
  ],
})
export class CckAutocompleteTheme {
  /**
   * Height, padding and text of the input.
   */
  readonly size = input<CckAutocompleteSize | null>();
  private readonly field = inject(CckFormFieldTheme, { optional: true });
  /** The size of the input: its own, else the one of its field. @internal */
  readonly _size = computed(() => resolveInheritedValue(this.size(), this.field?.size()));
}

/**
 * The cocokits theme options of the Autocomplete list. It sits on the same element as the base panel
 * (`cck-autocomplete`) and provides the value to it; the base renders `data-indicator` on the list. The option
 * resolves in order: the input, then the `provideCckTheme` override, then the config default (none); `null` removes
 * the attribute. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-autocomplete #auto="cckAutocomplete" indicator="checkbox">
 *   <cck-autocomplete-option value="Apple">Apple</cck-autocomplete-option>
 * </cck-autocomplete>
 * @cckPart content
 */
@Directive({
  selector: 'cck-autocomplete',
  host: {
    '[attr.indicator]': 'null',
  },
  providers: [
    provideThemeOptions(
      'autocomplete',
      forwardRef(() => CckAutocompleteContentTheme),
      (theme: CckAutocompleteContentTheme) => ({ indicator: theme.indicator }),
    ),
  ],
})
export class CckAutocompleteContentTheme {
  /**
   * Mark of the selected option, rendered on the list: a check after the text, a box before it, or none. Without it a
   * single list shows a check and a multiple list a box.
   */
  readonly indicator = input<CckAutocompleteIndicator | null>();
}
