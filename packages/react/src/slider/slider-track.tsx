'use client';

import { isValidElement, type MouseEvent, type PointerEvent, type ReactElement, type Ref } from 'react';
import { getSliderPointer, getSliderProps, sliderAnatomy } from '@cocokits/machines/slider';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { composeEventHandlers } from '../internal/compose-event-handlers';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { useSliderContext } from './slider-context';
import type { SliderPart, SliderRenderProps, SliderState, SliderTrackProps } from './slider.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

const isInput = (event: { readonly target: EventTarget }): boolean => (event.target as Element).localName === 'input';

function SliderTrackImpl({
  render,
  ref,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onMouseDown,
  ...rest
}: SliderTrackProps): ReactElement {
  const context = useSliderContext('Slider.Track');
  const themeAttrs = useThemeAttrs(sliderAnatomy).track;
  const { track } = getSliderProps(context.state, context.dispatch, context.field);
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const { dispatch, gesture } = context;
  const orientation = context.state.orientation ?? 'horizontal';

  // The machine gets the pointer along the axis and the box of the track, and never reads the layout.
  const measure = (event: PointerEvent<HTMLElement>): ReturnType<typeof getSliderPointer> =>
    getSliderPointer(orientation, event, event.currentTarget.getBoundingClientRect());

  const handlers = {
    onPointerDown: composeEventHandlers(onPointerDown, (event: PointerEvent<HTMLElement>) => {
      if (event.defaultPrevented) return;
      const result = dispatch({
        type: 'TRACK.POINTER_DOWN',
        ...measure(event),
        pointerId: event.pointerId,
        button: event.button,
        targetIsInput: isInput(event),
        event: event.nativeEvent,
      });
      if (result.capture === true) event.currentTarget.setPointerCapture(event.pointerId);
    }),
    onPointerMove: composeEventHandlers(onPointerMove, (event: PointerEvent<HTMLElement>) => {
      if (gesture.current?.kind !== 'pointer') return;
      dispatch({ type: 'TRACK.POINTER_MOVE', ...measure(event), pointerId: event.pointerId, event: event.nativeEvent });
    }),
    onPointerUp: composeEventHandlers(onPointerUp, (event: PointerEvent<HTMLElement>) => {
      if (gesture.current?.kind !== 'pointer') return;
      dispatch({ type: 'TRACK.POINTER_UP', pointerId: event.pointerId, event: event.nativeEvent });
    }),
    onPointerCancel: composeEventHandlers(onPointerCancel, (event: PointerEvent<HTMLElement>) => {
      if (gesture.current?.kind !== 'pointer') return;
      dispatch({ type: 'TRACK.POINTER_UP', pointerId: event.pointerId, event: event.nativeEvent });
    }),
    // A press on the track must not move the focus away from the thumb the machine focuses.
    onMouseDown: composeEventHandlers(onMouseDown, (event: MouseEvent<HTMLElement>) => {
      if (!isInput(event)) event.preventDefault();
    }),
  };
  const ours = { ...themeAttrs, ...toReactProps(track), ...handlers, ref: mergedRef };
  const props = mergeProps(ours, rest) as unknown as SliderRenderProps;
  return renderElement<SliderRenderProps, SliderState>(render, 'span', props, context.partState);
}

/**
 * The pointer target of the Slider. It renders a `<span>` that holds the range and the thumbs. A press on it moves
 * the nearest thumb to the pointer, and a drag follows the pointer until it is released.
 *
 * The positions of the range and the thumbs are measured against it.
 *
 * Native `span` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Slider.Track>
 *   <Slider.Range />
 *   <Slider.Thumb />
 * </Slider.Track>
 * @cckPart track
 * @param props - The Track props.
 * @returns The rendered element.
 */
export const SliderTrack: SliderPart<SliderTrackProps> = Object.assign(SliderTrackImpl, {
  displayName: 'Slider.Track',
});
