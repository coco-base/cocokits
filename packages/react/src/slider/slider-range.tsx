'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { getSliderProps, sliderAnatomy } from '@cocokits/machines/slider';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useSliderContext } from './slider-context';
import type { SliderPart, SliderRangeProps, SliderRenderProps, SliderState } from './slider.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

function SliderRangeImpl({ render, ref, ...rest }: SliderRangeProps): ReactElement {
  const context = useSliderContext('Slider.Range');
  const themeAttrs = useThemeAttrs(sliderAnatomy).range;
  const { range } = getSliderProps(context.state, context.dispatch, context.field);
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const ours = { ...themeAttrs, ...toReactProps(range), ref: mergedRef };
  const props = mergeProps(ours, rest) as unknown as SliderRenderProps;
  return renderElement<SliderRenderProps, SliderState>(render, 'span', props, context.partState);
}

/**
 * The filled part of the track: from its start to the thumb, or between the two thumbs of a range. It renders a
 * decorative `<span>`.
 *
 * It sets `--slider-range-start` and `--slider-range-end`, in percent of the track. The server render has them
 * already, because they come from the value, `min` and `max`.
 *
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Slider.Track>
 *   <Slider.Range />
 *   <Slider.Thumb />
 * </Slider.Track>
 * @cckPart range
 * @param props - The Range props.
 * @returns The rendered element.
 */
export const SliderRange: SliderPart<SliderRangeProps> = Object.assign(SliderRangeImpl, {
  displayName: 'Slider.Range',
});
