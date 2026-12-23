'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { getSliderProps, sliderAnatomy } from '@cocokits/machines/slider';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useSliderContext } from './slider-context';
import type { SliderPart, SliderRenderProps, SliderState, SliderValueProps } from './slider.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

function SliderValueImpl({ render, ref, ...rest }: SliderValueProps): ReactElement {
  const context = useSliderContext('Slider.Value');
  const themeAttrs = useThemeAttrs(sliderAnatomy).value;
  const { value, valueText } = getSliderProps(context.state, context.dispatch, context.field);
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const ours = { ...themeAttrs, ...toReactProps(value), children: valueText, ref: mergedRef };
  const props = mergeProps(ours, withoutReserved(rest, ['children'])) as unknown as SliderRenderProps;
  return renderElement<SliderRenderProps, SliderState>(render, 'output', props, context.partState);
}

/**
 * The text of the value. It renders an `<output>` that lists the ids of the inputs in `for` and does not announce
 * changes, because the slider already speaks its value.
 *
 * It shows the number as `format` and `locale` write it. A range shows the text of the `range` label, such as
 * `20 – 80`.
 *
 * Native `output` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Slider.Value />
 * @cckPart value
 * @param props - The Value props.
 * @returns The rendered element.
 */
export const SliderValue: SliderPart<SliderValueProps> = Object.assign(SliderValueImpl, {
  displayName: 'Slider.Value',
});
