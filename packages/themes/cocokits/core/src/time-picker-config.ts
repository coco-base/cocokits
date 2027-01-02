import type { ContentOption, RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { timePickerSizeDefaultMode, timePickerSizeModes } from './generated/token-modes';
import type { ThemeIconName } from './theme-icons';

/** Which mark the selected option of the Time picker list shows; no token collection holds it. */
const TIME_PICKER_INDICATORS = ['checkmark', 'none'] as const;

/** The options of the Time picker. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type TimePickerOptions = Readonly<{
  size: RootOption<typeof timePickerSizeModes>;
  /**
   * @cckValue checkmark - A check after the text.
   * @cckValue none - No mark; the selected option has a fill.
   */
  indicator: ContentOption<typeof TIME_PICKER_INDICATORS>;
  icons: { readonly triggerIcon: ThemeIconName; readonly optionIndicator: ThemeIconName };
}>;

/** The options of the Time picker. */
export const timePickerOptions: TimePickerOptions = {
  size: rootSize(
    timePickerSizeModes,
    timePickerSizeDefaultMode,
    'Height, padding and icon size of the box; inside a form field it takes the size of the field.',
  ),
  indicator: {
    attrName: 'indicator',
    values: TIME_PICKER_INDICATORS,
    default: 'checkmark',
    partNames: ['content'],
    description: 'Mark of the selected time: a check after the text, or none.',
  },
  icons: { triggerIcon: 'clock', optionIndicator: 'check' },
};
