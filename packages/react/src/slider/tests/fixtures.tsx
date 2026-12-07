import { fireEvent } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Slider } from '../index';
import type { SliderRootProps } from '../slider.types';

/** A Slider with one thumb, the range and the value text. */
export function One(props: SliderRootProps): ReactElement {
  return (
    <Slider.Root aria-label="Volume" {...props}>
      <Slider.Track>
        <Slider.Range />
        <Slider.Thumb />
      </Slider.Track>
      <Slider.Value />
    </Slider.Root>
  );
}

/** A Slider with two thumbs, the range and the value text. */
export function Pair(props: SliderRootProps): ReactElement {
  return (
    <Slider.Root aria-label="Price" defaultValue={[20, 80]} {...props}>
      <Slider.Track>
        <Slider.Range />
        <Slider.Thumb index={0} />
        <Slider.Thumb index={1} />
      </Slider.Track>
      <Slider.Value />
    </Slider.Root>
  );
}

/** The native inputs of the page, in document order. */
export const inputs = (): HTMLInputElement[] => [...document.querySelectorAll<HTMLInputElement>('input[type=range]')];

export const root = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('.cck-slider');
  if (element === null) throw new Error('No Slider.');
  return element;
};

export const track = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('.cck-slider__track');
  if (element === null) throw new Error('No track.');
  return element;
};

/** Gives the track a box of `size` along the axis and a stub for pointer capture. */
export function boxTrack(size = 200, vertical = false): HTMLElement {
  const element = track();
  element.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    right: vertical ? 20 : size,
    bottom: vertical ? size : 20,
    width: vertical ? 20 : size,
    height: vertical ? size : 20,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  element.setPointerCapture = () => undefined;
  element.releasePointerCapture = () => undefined;
  return element;
}

interface Point {
  readonly clientX?: number;
  readonly clientY?: number;
}

/** A primary pointer event of the track. */
export const press = (target: Element, point: Point, pointerId = 1): void => {
  fireEvent.pointerDown(target, { ...point, pointerId, button: 0, isPrimary: true });
};
export const move = (target: Element, point: Point, pointerId = 1): void => {
  fireEvent.pointerMove(target, { ...point, pointerId, isPrimary: true });
};
export const release = (target: Element, point: Point, pointerId = 1): void => {
  fireEvent.pointerUp(target, { ...point, pointerId, isPrimary: true });
};
