import { CckAutocomplete } from './autocomplete';
import { CckAutocompleteClear } from './autocomplete-clear';
import { CckAutocompleteOption } from './autocomplete-option';
import { CckAutocompleteOptionGroup, CckAutocompleteOptionGroupLabel } from './autocomplete-option-group';
import {
  CckAutocompleteEmpty,
  CckAutocompleteOptionDescription,
  CckAutocompleteOptionLeading,
} from './autocomplete-parts';
import { CckAutocompleteSeparator } from './autocomplete-separator';
import { CckAutocompleteTrigger } from './autocomplete-trigger';

export { CckAutocomplete } from './autocomplete';
export type { CckAutocompleteSelectedEvent } from './autocomplete';
export { CckAutocompleteTrigger } from './autocomplete-trigger';
export { CCK_AUTOCOMPLETE_HOST } from './autocomplete-host';
export type { CckAutocompleteHost, CckAutocompleteHostInput, CckAutocompleteHostedInput } from './autocomplete-host';
export { CckAutocompleteClear } from './autocomplete-clear';
export { CckAutocompleteOption } from './autocomplete-option';
export { CckAutocompleteOptionGroup, CckAutocompleteOptionGroupLabel } from './autocomplete-option-group';
export {
  CckAutocompleteEmpty,
  CckAutocompleteOptionDescription,
  CckAutocompleteOptionLeading,
} from './autocomplete-parts';
export { CckAutocompleteSeparator } from './autocomplete-separator';
export { CCK_AUTOCOMPLETE_CONFIG, provideCckAutocompleteConfig } from './autocomplete-types';
export type { CckAutocompleteConfig, CckAutocompleteItem, CckAutocompleteOptionRef } from './autocomplete-types';
export type { AutocompleteLabels, AutocompleteOptionConfig } from '@cocokits/machines/autocomplete';

/**
 * Everything you need to write an Autocomplete in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckAutocompleteImports]
 */
export const CckAutocompleteImports = [
  CckAutocompleteTrigger,
  CckAutocomplete,
  CckAutocompleteOption,
  CckAutocompleteOptionGroup,
  CckAutocompleteOptionGroupLabel,
  CckAutocompleteSeparator,
  CckAutocompleteEmpty,
  CckAutocompleteClear,
  CckAutocompleteOptionDescription,
  CckAutocompleteOptionLeading,
] as const;
