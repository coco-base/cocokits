'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { getSliderMarkIssues, getSliderProps, resolveSliderScale, sliderAnatomy } from '@cocokits/machines/slider';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useSliderContext } from './slider-context';
import type { SliderMarkProps } from './slider-marks.types';
import { useMarkWarnings } from './slider-marks';
import type { SliderPart, SliderRenderProps, SliderState } from './slider.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

function SliderMarkImpl({ value, render, ref, ...rest }: SliderMarkProps): ReactElement {
  const context = useSliderContext('Slider.Mark');
  const themeAttrs = useThemeAttrs(sliderAnatomy).mark;
  const parts = getSliderProps(context.state, context.dispatch, context.field);
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  useMarkWarnings(getSliderMarkIssues(resolveSliderScale(context.state), [value]).map((issue) => issue.message));
  const ours = { ...themeAttrs, ...toReactProps(parts.mark(value)), ref: mergedRef };
  const props = mergeProps(ours, rest) as unknown as SliderRenderProps;
  return renderElement<SliderRenderProps, SliderState>(render, 'span', props, context.partState);
}

/**
 * One mark at a value of the scale, written inside `Slider.Marks`. It renders a decorative `<span>` whose children
 * are its label; with no children it is a dot.
 *
 * It sets `--slider-mark-position` in percent of the track and has `data-in-range` while its value lies in the
 * filled range. A mark does not limit the value.
 *
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Slider.Marks>
 *   <Slider.Mark value={0}>Low</Slider.Mark>
 *   <Slider.Mark value={100}>High</Slider.Mark>
 * </Slider.Marks>
 * @cckPart mark
 * @param props - The Mark props.
 * @returns The rendered element.
 */
export const SliderMark: SliderPart<SliderMarkProps> = Object.assign(SliderMarkImpl, {
  displayName: 'Slider.Mark',
});
