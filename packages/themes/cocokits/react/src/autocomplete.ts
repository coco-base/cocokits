import { Autocomplete as BaseAutocomplete } from '@cocokits/react/autocomplete';
import { AutocompleteRoot, type AutocompleteRootComponent } from './autocomplete-root';

/** The cocokits {@link Autocomplete} parts: the themed `Root` and the base parts. */
interface AutocompleteNamespace {
  readonly Root: AutocompleteRootComponent;
  readonly Input: typeof BaseAutocomplete.Input;
  readonly Clear: typeof BaseAutocomplete.Clear;
  readonly Content: typeof BaseAutocomplete.Content;
  readonly Item: typeof BaseAutocomplete.Item;
  readonly ItemText: typeof BaseAutocomplete.ItemText;
  readonly ItemIndicator: typeof BaseAutocomplete.ItemIndicator;
  readonly Group: typeof BaseAutocomplete.Group;
  readonly GroupLabel: typeof BaseAutocomplete.GroupLabel;
  readonly Separator: typeof BaseAutocomplete.Separator;
  readonly Empty: typeof BaseAutocomplete.Empty;
  readonly OptionLeading: typeof BaseAutocomplete.OptionLeading;
  readonly OptionDescription: typeof BaseAutocomplete.OptionDescription;
}

/**
 * The cocokits Autocomplete as a namespace: the themed `Autocomplete.Root` and the base `Autocomplete.Input`,
 * `Autocomplete.Clear`, `Autocomplete.Content`, `Autocomplete.Item`, `Autocomplete.ItemText`,
 * `Autocomplete.ItemIndicator`, `Autocomplete.Group`, `Autocomplete.GroupLabel`, `Autocomplete.Separator`,
 * `Autocomplete.Empty`, `Autocomplete.OptionLeading` and `Autocomplete.OptionDescription`, which the theme styles
 * through the options of the root.
 */
export const Autocomplete: AutocompleteNamespace = {
  Root: AutocompleteRoot,
  Input: BaseAutocomplete.Input,
  Clear: BaseAutocomplete.Clear,
  Content: BaseAutocomplete.Content,
  Item: BaseAutocomplete.Item,
  ItemText: BaseAutocomplete.ItemText,
  ItemIndicator: BaseAutocomplete.ItemIndicator,
  Group: BaseAutocomplete.Group,
  GroupLabel: BaseAutocomplete.GroupLabel,
  Separator: BaseAutocomplete.Separator,
  Empty: BaseAutocomplete.Empty,
  OptionLeading: BaseAutocomplete.OptionLeading,
  OptionDescription: BaseAutocomplete.OptionDescription,
};
