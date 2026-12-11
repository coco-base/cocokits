import { normalizeSliderValue, resolveSliderScale, sliderValues } from './slider-value';
import type { SliderIssue, SliderProps, SliderScale, SliderValue } from './slider.types';

/** The props resolved once: the repaired scale and the value to show. */
export interface ResolvedSlider {
  /** The repaired scale. */
  readonly scale: SliderScale;
  /** The value to show. */
  readonly shown: SliderValue;
  /** The shown numbers, in thumb order. */
  readonly values: readonly number[];
  /** The number of thumbs the value needs. */
  readonly count: 1 | 2;
  /** The issues of the scale and the value. */
  readonly issues: readonly SliderIssue[];
}

/**
 * Repairs the scale and normalises the value of the props. Every transition and every part starts from it.
 *
 * @param state - The author's props.
 * @returns The scale, the shown value and the issues.
 */
export function resolveSlider(state: SliderProps): ResolvedSlider {
  const scale = resolveSliderScale(state);
  const { value: shown, issues } = normalizeSliderValue(state.value, scale);
  const values = sliderValues(shown);
  return { scale, shown, values, count: values.length === 2 ? 2 : 1, issues: [...scale.issues, ...issues] };
}
