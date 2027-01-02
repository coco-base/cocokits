import type { OptionalOption, RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { selectSizeDefaultMode, selectSizeModes } from './generated/token-modes';
import type { ThemeIconName } from './theme-icons';

/** Which mark an option of the Select list shows; no token collection holds it. */
const SELECT_INDICATORS = ['checkmark', 'checkbox', 'none'] as const;

/** The options of the Select. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type SelectOptions = Readonly<{
  size: RootOption<typeof selectSizeModes>;
  /**
   * @cckValue checkmark - A check after the text.
   * @cckValue checkbox - A box before the text.
   * @cckValue none - No mark; the selected option has a fill.
   */
  indicator: OptionalOption<typeof SELECT_INDICATORS, readonly ['content']>;
  icons: { readonly dropdownIcon: ThemeIconName; readonly optionIndicator: ThemeIconName };
}>;

/** The options of the Select. */
export const selectOptions: SelectOptions = {
  size: rootSize(
    selectSizeModes,
    selectSizeDefaultMode,
    'Height, padding and icon size of the trigger; inside a form field it takes the size of the field.',
  ),
  indicator: {
    attrName: 'indicator',
    values: SELECT_INDICATORS,
    default: null,
    partNames: ['content'],
    description:
      'Mark of the selected option: a check after the text, a box before it, or none. Without it a single list shows a check and a multiple list a box.',
  },
  icons: { dropdownIcon: 'chevron-down', optionIndicator: 'check' },
};
