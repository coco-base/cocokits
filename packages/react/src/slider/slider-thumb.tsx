'use client';

import {
  isValidElement,
  useCallback,
  useRef,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
} from 'react';
import {
  getSliderProps,
  sliderAnatomy,
  type SliderThumbAuthor,
  type SliderThumbIndex,
} from '@cocokits/machines/slider';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { useSliderContext } from './slider-context';
import type { SliderPart, SliderThumbProps, SliderThumbRenderProps, SliderThumbState } from './slider.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes the machine owns on the input: a value the author passes for them is ignored. */
const inputReserved: readonly string[] = ['aria-invalid', 'aria-readonly', 'aria-orientation', 'type', 'role'];

function SliderThumbImpl({
  index = 0,
  id,
  name,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-valuetext': ariaValueText,
  render,
  className,
  style,
  ref,
  ...rest
}: SliderThumbProps): ReactElement {
  const context = useSliderContext('Slider.Thumb');
  const themeAttrs = useThemeAttrs(sliderAnatomy);
  const place: SliderThumbIndex = index;
  const author: SliderThumbAuthor = { id, name, ariaLabel, ariaLabelledBy, ariaValueText };
  const thumbs = place === 0 ? [author] : [undefined, author];
  const parts = getSliderProps({ ...context.state, thumbs }, context.dispatch, context.field);
  const { onKeyDown, onInput, onChange, ...inputAttrs } = parts.input(place);

  // The native `change` event ends the change of the native thumb. React maps its own `onChange` to `input`.
  const onNativeChange = useRef(onChange);
  useIsomorphicLayoutEffect(() => {
    onNativeChange.current = onChange;
  });
  const { setInput, registerThumb } = context;
  const attach = useCallback(
    (node: HTMLInputElement | null): (() => void) | undefined => {
      if (node === null) return undefined;
      setInput(place, node);
      const listener = (event: Event): void => {
        onNativeChange.current(event);
      };
      node.addEventListener('change', listener);
      return () => {
        node.removeEventListener('change', listener);
        setInput(place, null);
      };
    },
    [setInput, place],
  );
  const mergedInputRef = useMergedRef<HTMLInputElement>(ref, attach, undefined);
  useIsomorphicLayoutEffect(() => registerThumb(place, id), [registerThumb, place, id]);

  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const thumbRef = useMergedRef<HTMLElement>(elementRef, undefined, undefined);

  const input = (
    <input
      {...themeAttrs.input}
      {...mergeProps(
        {
          ...toReactProps(inputAttrs),
          onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
            onKeyDown(event.nativeEvent);
          },
          onChange: (event: ChangeEvent<HTMLInputElement>) => {
            onInput(event.nativeEvent);
          },
        },
        withoutReserved(rest, inputReserved),
      )}
      ref={mergedInputRef}
    />
  );
  const ours = { ...themeAttrs.thumb, ...toReactProps(parts.thumb(place)), children: input, ref: thumbRef };
  const props = mergeProps(ours, { className, style }) as unknown as SliderThumbRenderProps;
  const state: SliderThumbState = { ...context.partState, index: place };
  return renderElement<SliderThumbRenderProps, SliderThumbState>(render, 'span', props, state);
}

/**
 * The handle of the Slider. It renders a `<span>` that holds the native `<input type="range">` of the thumb, and
 * sets `--slider-thumb-position`, in percent of the track.
 *
 * With one thumb, write one `Slider.Thumb`. A range needs two, with `index` `0` and `1`, so that the server render
 * puts each thumb in place. The thumb of a range stops at its neighbour.
 *
 * `className`, `style` and `render` go to the thumb element. Every other prop and `ref` go to the input, which has
 * the keys, the focus and the form value. The theme hides the input and shows the thumb in its place.
 *
 * @example
 * <Slider.Root defaultValue={[20, 80]} aria-label="Price">
 *   <Slider.Track>
 *     <Slider.Range />
 *     <Slider.Thumb index={0} />
 *     <Slider.Thumb index={1} />
 *   </Slider.Track>
 * </Slider.Root>
 * @cckPart thumb
 * @param props - The Thumb props.
 * @returns The rendered thumb with its input.
 */
export const SliderThumb: SliderPart<SliderThumbProps> = Object.assign(SliderThumbImpl, {
  displayName: 'Slider.Thumb',
});
