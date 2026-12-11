import { CckSlider } from './slider';
import { CckSliderThumb } from './slider-thumb';
import { CckSliderValue } from './slider-value';

export { CckSlider } from './slider';
export type { CckSliderChangeDetails, CckSliderChangeReason, NumberFormatOptions, SliderValue } from './slider';
export { CckSliderThumb } from './slider-thumb';
export { CckSliderValue } from './slider-value';
export { CCK_SLIDER_CONFIG, provideCckSliderConfig } from './slider-config';
export type { CckSliderConfig } from './slider-config';

/**
 * Everything you need to write a Slider in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckSliderImports]
 */
export const CckSliderImports = [CckSlider, CckSliderThumb, CckSliderValue] as const;
