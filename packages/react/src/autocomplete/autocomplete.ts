import { AutocompleteClear } from './autocomplete-clear';
import { AutocompleteContent } from './autocomplete-content';
import { AutocompleteEmpty } from './autocomplete-empty';
import { AutocompleteGroup } from './autocomplete-group';
import { AutocompleteGroupLabel } from './autocomplete-group-label';
import { AutocompleteInput } from './autocomplete-input';
import { AutocompleteItem } from './autocomplete-item';
import { AutocompleteItemIndicator } from './autocomplete-item-indicator';
import { AutocompleteItemText } from './autocomplete-item-text';
import { AutocompleteOptionDescription } from './autocomplete-option-description';
import { AutocompleteOptionLeading } from './autocomplete-option-leading';
import { AutocompleteRoot } from './autocomplete-root';
import { AutocompleteSeparator } from './autocomplete-separator';
import type {
  AutocompleteClearProps,
  AutocompleteContentProps,
  AutocompleteEmptyProps,
  AutocompleteGroupLabelProps,
  AutocompleteGroupProps,
  AutocompleteInputProps,
  AutocompleteItemComponent,
  AutocompleteItemIndicatorProps,
  AutocompleteItemTextProps,
  AutocompleteOptionDescriptionProps,
  AutocompleteOptionLeadingProps,
  AutocompleteSeparatorProps,
} from './autocomplete-parts.types';
import type { AutocompletePart, AutocompleteRootComponent } from './autocomplete.types';

/** The shape of the {@link Autocomplete} namespace. */
interface AutocompleteNamespace {
  readonly Root: AutocompleteRootComponent;
  readonly Input: AutocompletePart<AutocompleteInputProps>;
  readonly Clear: AutocompletePart<AutocompleteClearProps>;
  readonly Content: AutocompletePart<AutocompleteContentProps>;
  readonly Item: AutocompleteItemComponent;
  readonly ItemText: AutocompletePart<AutocompleteItemTextProps>;
  readonly ItemIndicator: AutocompletePart<AutocompleteItemIndicatorProps>;
  readonly Group: AutocompletePart<AutocompleteGroupProps>;
  readonly GroupLabel: AutocompletePart<AutocompleteGroupLabelProps>;
  readonly Separator: AutocompletePart<AutocompleteSeparatorProps>;
  readonly Empty: AutocompletePart<AutocompleteEmptyProps>;
  readonly OptionLeading: AutocompletePart<AutocompleteOptionLeadingProps>;
  readonly OptionDescription: AutocompletePart<AutocompleteOptionDescriptionProps>;
}

/**
 * The Autocomplete parts as a namespace: `Autocomplete.Root`, `Autocomplete.Input`, `Autocomplete.Clear`,
 * `Autocomplete.Content`, `Autocomplete.Item`, `Autocomplete.ItemText`, `Autocomplete.ItemIndicator`,
 * `Autocomplete.Group`, `Autocomplete.GroupLabel`, `Autocomplete.Separator`, `Autocomplete.Empty`,
 * `Autocomplete.OptionLeading` and `Autocomplete.OptionDescription`. A text input that suggests options in a list
 * below it; the Root holds the value, the text and the open state.
 */
export const Autocomplete: AutocompleteNamespace = {
  Root: AutocompleteRoot,
  Input: AutocompleteInput,
  Clear: AutocompleteClear,
  Content: AutocompleteContent,
  Item: AutocompleteItem,
  ItemText: AutocompleteItemText,
  ItemIndicator: AutocompleteItemIndicator,
  Group: AutocompleteGroup,
  GroupLabel: AutocompleteGroupLabel,
  Separator: AutocompleteSeparator,
  Empty: AutocompleteEmpty,
  OptionLeading: AutocompleteOptionLeading,
  OptionDescription: AutocompleteOptionDescription,
};
