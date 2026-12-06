import { BOOLEAN_VALUES, type OptionalOption, type RootOption } from './option-types';
import { svgIconSizeModes, themeActiveColorModes } from './generated/token-modes';

/** The icon is 1em and `currentColor` until the author gives a size or a color. */
export type SvgIconOptions = Readonly<{
  size: OptionalOption<typeof svgIconSizeModes>;
  color: OptionalOption<typeof themeActiveColorModes>;
  rtlMirror: RootOption<typeof BOOLEAN_VALUES>;
}>;

/** The options of the Svg Icon. */
export const svgIconOptions: SvgIconOptions = {
  size: {
    attrName: 'size',
    values: svgIconSizeModes,
    default: null,
    partNames: ['root'],
    description: 'Size of the icon. Without it the icon is 1em and follows the font size around it.',
  },
  color: {
    attrName: 'cck-color',
    values: themeActiveColorModes,
    default: null,
    partNames: ['root'],
    description: 'Color family. Without it the icon takes the color of the text around it.',
  },
  rtlMirror: {
    attrName: 'rtl-mirror',
    values: BOOLEAN_VALUES,
    default: false,
    partNames: ['root'],
    description: 'Mirrors the icon in a right-to-left context, for an icon that points along the text.',
  },
};
