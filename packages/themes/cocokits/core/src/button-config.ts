import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import {
  buttonSizeDefaultMode,
  buttonSizeModes,
  themeActiveColorDefaultMode,
  themeActiveColorModes,
} from './generated/token-modes';

/** No token collection holds the variants, so they are written by hand. The Icon Button uses them too. */
export const BUTTON_VARIANTS = ['primary', 'soft', 'outline', 'basic'] as const;

/** The options of the Button. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type ButtonOptions = Readonly<{
  /**
   * @cckValue primary - A full fill.
   * @cckValue soft - A light fill.
   * @cckValue outline - A border.
   * @cckValue basic - Only the text, with no fill and no border at rest.
   */
  variant: RootOption<typeof BUTTON_VARIANTS>;
  color: RootOption<typeof themeActiveColorModes>;
  size: RootOption<typeof buttonSizeModes>;
}>;

/** The options of the Button. */
export const buttonOptions: ButtonOptions = {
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
  size: rootSize(buttonSizeModes, buttonSizeDefaultMode, 'Minimum height, padding and text.'),
};
