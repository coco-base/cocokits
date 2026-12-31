import type { OptionalOption, RootOption } from './option-types';
import { inheritable, LABEL_POSITIONS, rootSize } from './option-helpers';
import {
  radioSizeDefaultMode,
  radioSizeModes,
  themeActiveColorDefaultMode,
  themeActiveColorModes,
} from './generated/token-modes';

/** The options of the Radio. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type RadioOptions = Readonly<{
  size: RootOption<typeof radioSizeModes>;
  color: RootOption<typeof themeActiveColorModes>;
  /**
   * @cckValue after - The label follows the control.
   * @cckValue before - The label comes before the control.
   */
  labelPosition: RootOption<typeof LABEL_POSITIONS>;
}>;

/** The options exist to be inherited by the radios of a group; the layout is CSS on its own attributes. */
export type RadioGroupOptions = Readonly<{
  size: OptionalOption<typeof radioSizeModes>;
  color: OptionalOption<typeof themeActiveColorModes>;
  /**
   * @cckValue after - The label follows the control.
   * @cckValue before - The label comes before the control.
   */
  labelPosition: OptionalOption<typeof LABEL_POSITIONS>;
}>;

/** The options of the Radio. */
export const radioOptions: RadioOptions = {
  size: rootSize(radioSizeModes, radioSizeDefaultMode, 'Size of the radio.'),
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
    description: 'Whether the label follows the radio or precedes it, in the writing direction.',
  },
};

/** The options of the Radio Group. */
export const radioGroupOptions: RadioGroupOptions = {
  size: inheritable('size', radioSizeModes, 'Size of its radios that set none of their own.'),
  color: inheritable('cck-color', themeActiveColorModes, 'Color family of its radios that set none of their own.'),
  labelPosition: inheritable('label-position', LABEL_POSITIONS, 'Label side of its radios that set none.'),
};
