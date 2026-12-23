import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import {
  sliderSizeDefaultMode,
  sliderSizeModes,
  themeActiveColorModes,
  type ThemeActiveColorMode,
} from './generated/token-modes';

/** The Active Color families without neutral: its range would be the color of the unfilled track. */
const SLIDER_COLORS: readonly Exclude<ThemeActiveColorMode, 'neutral'>[] = themeActiveColorModes.filter(
  (mode): mode is Exclude<ThemeActiveColorMode, 'neutral'> => mode !== 'neutral',
);

/** The options of the Slider. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type SliderOptions = Readonly<{
  size: RootOption<typeof sliderSizeModes>;
  color: RootOption<typeof SLIDER_COLORS>;
}>;

/** The options of the Slider. */
export const sliderOptions: SliderOptions = {
  size: rootSize(sliderSizeModes, sliderSizeDefaultMode, 'Size of the track and the thumb.'),
  color: {
    attrName: 'cck-color',
    values: SLIDER_COLORS,
    default: 'brand',
    partNames: ['root'],
    description: 'Color family of the filled range.',
  },
};
