import type { Option, OptionalOption } from './option-types';
import { autocompleteInputSizeDefaultMode, autocompleteInputSizeModes } from './generated/token-modes';
import type { ThemeIconName } from './theme-icons';

/** Which mark an option of the Autocomplete list shows; no token collection holds it. */
const AUTOCOMPLETE_INDICATORS = ['checkmark', 'checkbox', 'none'] as const;

/** The options of the Autocomplete. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type AutocompleteOptions = Readonly<{
  size: Option<typeof autocompleteInputSizeModes, readonly ['input']>;
  /**
   * @cckValue checkmark - A check after the text.
   * @cckValue checkbox - A box before the text.
   * @cckValue none - No mark; the selected option has a fill.
   */
  indicator: OptionalOption<typeof AUTOCOMPLETE_INDICATORS, readonly ['content']>;
  icons: { readonly clear: ThemeIconName; readonly optionIndicator: ThemeIconName };
}>;

/** The options of the Autocomplete. */
export const autocompleteOptions: AutocompleteOptions = {
  size: {
    attrName: 'size',
    values: autocompleteInputSizeModes,
    default: autocompleteInputSizeDefaultMode,
    partNames: ['input'],
    description: 'Height, padding and text of the input; inside a form field it takes the size of the field.',
  },
  indicator: {
    attrName: 'indicator',
    values: AUTOCOMPLETE_INDICATORS,
    default: null,
    partNames: ['content'],
    description:
      'Mark of the selected option: a check after the text, a box before it, or none. Without it a single list shows a check and a multiple list a box.',
  },
  icons: { clear: 'circle-xmark', optionIndicator: 'check' },
};
