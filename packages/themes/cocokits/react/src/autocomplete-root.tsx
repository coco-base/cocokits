'use client';

import { useContext, type ReactElement } from 'react';
import {
  Autocomplete as BaseAutocomplete,
  type AutocompleteRootProps as BaseAutocompleteRootProps,
} from '@cocokits/react/autocomplete';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { FormFieldThemeContext } from './theme-contexts';

type AutocompleteOptions = CocokitsThemeConfig['components']['autocomplete'];

/** The `size` values of the cocokits theme. */
export type AutocompleteSize = AutocompleteOptions['size']['values'][number];
/** The `indicator` values of the cocokits theme. */
export type AutocompleteIndicator = AutocompleteOptions['indicator']['values'][number];

/** Props of the themed {@link Autocomplete.Root}: the base props plus the two cocokits options. */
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

function ThemedAutocompleteRoot<T = string, M extends boolean = false, R extends boolean = boolean>({
  size,
  indicator,
  ...props
}: AutocompleteRootProps<T, M, R>): ReactElement {
  const field = useContext(FormFieldThemeContext);
  return (
    <ThemeOptionsProvider
      componentName="autocomplete"
      options={{ size: resolveInheritedValue(size, field.size), indicator }}
    >
      <BaseAutocomplete.Root<T, M, R> {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link Autocomplete.Root}: a generic function component with its `displayName`. */
export interface AutocompleteRootComponent {
  <T = string, M extends boolean = false, R extends boolean = boolean>(
    props: AutocompleteRootProps<T, M, R>,
  ): ReactElement;
  displayName: string;
}

/**
 * The cocokits Autocomplete root. It renders the base Autocomplete root, which has no element, and supplies `size`
 * and `indicator` to it, which render `data-size` on the input and `data-indicator` on the list. Each option
 * resolves in order: the prop, then (for `size`) the size of the `FormField` around it, then the `ThemeProvider`
 * override, then the config default; `null` removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Autocomplete.Root size="lg">
 *   <Autocomplete.Input aria-label="Fruit" />
 *   <Autocomplete.Content>
 *     <Autocomplete.Item value="Apple"><Autocomplete.ItemText>Apple</Autocomplete.ItemText></Autocomplete.Item>
 *   </Autocomplete.Content>
 * </Autocomplete.Root>
 * @typeParam T - The type of an option's value. Defaults to `string`.
 * @typeParam M - The type of `multiple`: `true` makes the value a list. Defaults to `false`.
 * @typeParam R - The type of `requireSelection`. `true` takes the typed text out of the type of the value. The default is `boolean`.
 * @cckPart root
 */
export const AutocompleteRoot: AutocompleteRootComponent = Object.assign(ThemedAutocompleteRoot, {
  displayName: 'Autocomplete.Root',
});
