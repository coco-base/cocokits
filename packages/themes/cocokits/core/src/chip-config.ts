import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import {
  chipListSizeDefaultMode,
  chipListSizeModes,
  chipSizeDefaultMode,
  chipSizeModes,
} from './generated/token-modes';
import type { ThemeIconName } from './theme-icons';

/** The options of the Chip. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type ChipOptions = Readonly<{
  size: RootOption<typeof chipSizeModes>;
  icons: { readonly remove: ThemeIconName; readonly check: ThemeIconName };
}>;

/** The list sizes its own row and its text box; inside a FormField it takes the field's size. */
export type ChipListOptions = Readonly<{
  size: RootOption<typeof chipListSizeModes>;
}>;

/** The options of the Chip. */
export const chipOptions: ChipOptions = {
  size: rootSize(chipSizeModes, chipSizeDefaultMode, 'Height of the chip.'),
  icons: { remove: 'circle-xmark', check: 'check' },
};

/** The options of the Chip List. */
export const chipListOptions: ChipListOptions = {
  size: rootSize(
    chipListSizeModes,
    chipListSizeDefaultMode,
    'Height of its text box and its row; inside a form field it takes the size of the field.',
  ),
};
