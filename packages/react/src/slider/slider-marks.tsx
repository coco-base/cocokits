'use client';

import { isValidElement, useEffect, useRef, type HTMLAttributes, type ReactElement, type Ref } from 'react';
import {
  getSliderMarkIssues,
  getSliderMarkValues,
  getSliderProps,
  resolveSliderScale,
  sliderAnatomy,
} from '@cocokits/machines/slider';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { isDevelopment } from '../internal/dev';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useSliderContext } from './slider-context';
import type { SliderMarksProps } from './slider-marks.types';
import type { SliderPart, SliderRenderProps, SliderState } from './slider.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/**
 * Logs the warnings of the marks once for each text and part instance, in development only.
 *
 * @param messages - The warning texts; empty when the marks are fine.
 */
export function useMarkWarnings(messages: readonly string[]): void {
  const key = messages.join('\n');
  const logged = useRef(new Set<string>());
  useEffect(() => {
    if (!isDevelopment() || key === '') return;
    for (const line of key.split('\n')) {
      if (logged.current.has(line)) continue;
      logged.current.add(line);
      console.warn(line);
    }
  }, [key]);
}

function SliderMarksImpl({ render, ref, children, ...rest }: SliderMarksProps): ReactElement {
  const context = useSliderContext('Slider.Marks');
  const theme = useThemeAttrs(sliderAnatomy);
  const parts = getSliderProps(context.state, context.dispatch, context.field);
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const automatic = children === undefined || children === null;
  const scale = resolveSliderScale(context.state);
  useMarkWarnings(automatic ? getSliderMarkIssues(scale).map((issue) => issue.message) : []);
  const marks = automatic
    ? getSliderMarkValues(scale).map((value) => (
        <span key={value} {...theme.mark} {...(toReactProps(parts.mark(value)) as HTMLAttributes<HTMLSpanElement>)} />
      ))
    : children;
  const ours = { ...theme.marks, ...toReactProps(parts.marks), children: marks, ref: mergedRef };
  const props = mergeProps(ours, rest) as unknown as SliderRenderProps;
  return renderElement<SliderRenderProps, SliderState>(render, 'span', props, context.partState);
}

/**
 * The marks of the track. It renders a decorative `<span>`, hidden from assistive technology, that holds one mark
 * at a place of the scale. With no children it draws a mark at every step; put `Slider.Mark` parts in it to mark
 * chosen values, with or without a label.
 *
 * A mark under the filled range has `data-in-range`. The places are percents of the track, so the server render
 * has them already.
 *
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Slider.Track>
 *   <Slider.Range />
 *   <Slider.Marks />
 *   <Slider.Thumb />
 * </Slider.Track>
 * @cckPart marks
 * @param props - The Marks props.
 * @returns The rendered element.
 */
export const SliderMarks: SliderPart<SliderMarksProps> = Object.assign(SliderMarksImpl, {
  displayName: 'Slider.Marks',
});
