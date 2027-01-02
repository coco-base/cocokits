export { default as AutocompleteRoot } from './AutocompleteRoot.vue';
export { default as AutocompleteInput } from './AutocompleteInput.vue';
export { default as AutocompleteCancel } from './AutocompleteCancel.vue';
export { default as AutocompleteContent } from './AutocompleteContent.vue';
export { default as AutocompleteItem } from './AutocompleteItem.vue';
export { default as AutocompleteItemText } from './AutocompleteItemText.vue';
export { default as AutocompleteItemIndicator } from './AutocompleteItemIndicator.vue';
export { default as AutocompleteOptionLeading } from './AutocompleteOptionLeading.vue';
export { default as AutocompleteOptionDescription } from './AutocompleteOptionDescription.vue';
export { default as AutocompleteGroup } from './AutocompleteGroup.vue';
export { default as AutocompleteLabel } from './AutocompleteLabel.vue';
export { default as AutocompleteSeparator } from './AutocompleteSeparator.vue';
export { default as AutocompleteEmpty } from './AutocompleteEmpty.vue';
export { provideAutocompleteConfig } from '../internal/autocomplete-config';
export type { AutocompleteConfig } from '../internal/autocomplete-config';
export type {
  AutocompleteLabels,
  AutocompleteOptionConfig,
  AutocompleteRootEmits,
  AutocompleteRootProps,
  AutocompleteValueOf,
} from './autocomplete.types';
export type {
  AutocompleteCancelProps,
  AutocompleteContentProps,
  AutocompleteEmptyProps,
  AutocompleteGroupProps,
  AutocompleteInputEmits,
  AutocompleteInputProps,
  AutocompleteItemEmits,
  AutocompleteItemIndicatorProps,
  AutocompleteItemProps,
  AutocompleteItemTextProps,
  AutocompleteLabelProps,
  AutocompleteOptionDescriptionProps,
  AutocompleteOptionLeadingProps,
  AutocompleteSeparatorProps,
} from './autocomplete-parts.types';
