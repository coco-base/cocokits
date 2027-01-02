import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { datePickerSizeDefaultMode, datePickerSizeModes } from './generated/token-modes';
import type { ThemeIconName } from './theme-icons';

/**
 * The options of the Date picker and the Date range picker (both read the key `date-picker`). Not an interface: an
 * interface has no index signature, which `ThemeConfig` needs.
 */
export type DatePickerOptions = Readonly<{
  size: RootOption<typeof datePickerSizeModes>;
  icons: { readonly triggerIcon: ThemeIconName };
}>;

/** The options of the Date picker. */
export const datePickerOptions: DatePickerOptions = {
  size: rootSize(
    datePickerSizeModes,
    datePickerSizeDefaultMode,
    'Height, padding and icon size; inside a form field it takes the size of the field.',
  ),
  icons: { triggerIcon: 'calendar' },
};
