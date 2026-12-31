import type { AutocompleteRootProps as BaseAutocompleteRootProps } from '@cocokits/vue/autocomplete';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type AutocompleteOptions = CocokitsThemeConfig['components']['autocomplete'];

/** The `size` values of the cocokits theme. */
export type AutocompleteSize = AutocompleteOptions['size']['values'][number];
/** The `indicator` values of the cocokits theme. */
export type AutocompleteIndicator = AutocompleteOptions['indicator']['values'][number];

/**
 * Props of the cocokits AutocompleteRoot. It renders the base AutocompleteRoot, which has no element, and supplies
 * `size` and `indicator` to it, which render `data-size` on the input and `data-indicator` on the list. Each option
 * resolves as own option, then (for `size`) the size of the `FormField` around it, then `ThemeProvider` override,
 * then config default; `null` removes the attribute. Bind the value with `v-model`.
 *
 * @example
 * <AutocompleteRoot v-model="fruit" size="lg">
 *   <AutocompleteInput aria-label="Fruit" />
 *   <AutocompleteContent>
 *     <AutocompleteItem value="Apple"><AutocompleteItemText>Apple</AutocompleteItemText></AutocompleteItem>
 *   </AutocompleteContent>
 * </AutocompleteRoot>
 *
 * @typeParam T - The type of an option's value. Defaults to `string`.
 * @typeParam M - The type of `multiple`: `true` makes the value a list. Defaults to `false`.
 * @typeParam R - The type of `requireSelection`: `true` takes the typed text out of the value type. Defaults to `false`.
 * @cckPart root
 */
export interface AutocompleteRootProps<
  T = string,
  M extends boolean = false,
  R extends boolean = false,
> extends BaseAutocompleteRootProps<T, M, R> {
  /**
   * Height, padding and text of the input. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: AutocompleteSize | null | undefined;
  /**
   * Mark of the selected option, rendered on the list: a check after the text, a box before it, or none. Without it
   * a single list shows a check and a multiple list a box.
   */
  readonly indicator?: AutocompleteIndicator | null | undefined;
}
