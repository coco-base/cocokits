import { h, type VNode } from 'vue';
import {
  AutocompleteCancel,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemIndicator,
  AutocompleteItemText,
} from '../src/index';

/** An option with its indicator and its text. */
export const option = (value: string): VNode =>
  h(AutocompleteItem, { value }, () => [h(AutocompleteItemIndicator), h(AutocompleteItemText, null, () => value)]);

/** The input (named `Fruit`), the clear part and the list around two options, for a themed `AutocompleteRoot`. */
export const autocompleteParts = (): VNode[] => [
  h(AutocompleteInput, { 'aria-label': 'Fruit' }),
  h(AutocompleteCancel),
  h(AutocompleteContent, null, () => [option('Apple'), option('Pear')]),
];
