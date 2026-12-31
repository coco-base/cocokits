import type { RootOption } from './option-types';
import { LABEL_POSITIONS, rootSize } from './option-helpers';
import {
  checkboxSizeDefaultMode,
  checkboxSizeModes,
  themeActiveColorDefaultMode,
  themeActiveColorModes,
} from './generated/token-modes';
import type { ThemeIconName } from './theme-icons';

/** The options of the Checkbox. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type CheckboxOptions = Readonly<{
  size: RootOption<typeof checkboxSizeModes>;
  color: RootOption<typeof themeActiveColorModes>;
  /**
   * @cckValue after - The label follows the control.
   * @cckValue before - The label comes before the control.
   */
  labelPosition: RootOption<typeof LABEL_POSITIONS>;
  icons: { readonly background: ThemeIconName };
}>;

/** The options of the Checkbox. */
export const checkboxOptions: CheckboxOptions = {
  size: rootSize(checkboxSizeModes, checkboxSizeDefaultMode, 'Size of the box and its label text.'),
  color: {
    attrName: 'cck-color',
    values: themeActiveColorModes,
    default: themeActiveColorDefaultMode,
    partNames: ['root'],
    description: 'Color family of the checked state.',
  },
  labelPosition: {
    attrName: 'label-position',
    values: LABEL_POSITIONS,
    default: 'after',
    partNames: ['root'],
    description: 'Whether the label follows the box or precedes it, in the writing direction.',
  },
  icons: { background: 'check' },
};
