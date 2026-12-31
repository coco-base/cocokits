import { BUTTON_VARIANTS } from './button-config';
import { BOOLEAN_VALUES, type RootOption } from './option-types';
import { rootSize } from './option-helpers';
import {
  iconButtonSizeDefaultMode,
  iconButtonSizeModes,
  themeActiveColorDefaultMode,
  themeActiveColorModes,
} from './generated/token-modes';

/** The options of the Icon Button. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type IconButtonOptions = Readonly<{
  /**
   * @cckValue primary - A full fill.
   * @cckValue soft - A light fill.
   * @cckValue outline - A border.
   * @cckValue basic - Only the icon, with no fill and no border at rest.
   */
  variant: RootOption<typeof BUTTON_VARIANTS>;
  color: RootOption<typeof themeActiveColorModes>;
  size: RootOption<typeof iconButtonSizeModes>;
  rounded: RootOption<typeof BOOLEAN_VALUES>;
}>;

/** The options of the Icon Button. */
export const iconButtonOptions: IconButtonOptions = {
  variant: {
    attrName: 'variant',
    values: BUTTON_VARIANTS,
    default: 'primary',
    partNames: ['root'],
    description: 'Fill and border style.',
  },
  color: {
    attrName: 'cck-color',
    values: themeActiveColorModes,
    default: themeActiveColorDefaultMode,
    partNames: ['root'],
    description: 'Color family of the button.',
  },
  size: rootSize(iconButtonSizeModes, iconButtonSizeDefaultMode, 'Side of the square and size of the icon.'),
  rounded: {
    attrName: 'rounded',
    values: BOOLEAN_VALUES,
    default: false,
    partNames: ['root'],
    description: 'Fully round corners (a circle).',
  },
};
