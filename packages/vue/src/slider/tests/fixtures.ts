import { fireEvent } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { SliderRange, SliderRoot, SliderThumb, SliderTrack, SliderValue } from '../index';

type Props = Record<string, unknown>;

/** A Slider with one thumb, the range and the value text. */
export function one(props: Props = {}): VNode {
  return h(SliderRoot, { ariaLabel: 'Volume', ...props }, () => [
    h(SliderTrack, null, () => [h(SliderRange), h(SliderThumb)]),
    h(SliderValue),
  ]);
}

/** A Slider with two thumbs, the range and the value text. */
export function pair(props: Props = {}): VNode {
  return h(SliderRoot, { ariaLabel: 'Price', defaultValue: [20, 80], ...props }, () => [
    h(SliderTrack, null, () => [h(SliderRange), h(SliderThumb, { index: 0 }), h(SliderThumb, { index: 1 })]),
    h(SliderValue),
  ]);
}

/** The native inputs of the page, in document order. */
export const inputs = (): HTMLInputElement[] => [...document.querySelectorAll<HTMLInputElement>('input[type=range]')];

export const values = (): string[] => inputs().map((input) => input.value);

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
export const press = (target: Element, point: Point, pointerId = 1): Promise<void> =>
  fireEvent.pointerDown(target, { ...point, pointerId, button: 0, isPrimary: true });
export const move = (target: Element, point: Point, pointerId = 1): Promise<void> =>
  fireEvent.pointerMove(target, { ...point, pointerId, isPrimary: true });
export const release = (target: Element, point: Point, pointerId = 1): Promise<void> =>
  fireEvent.pointerUp(target, { ...point, pointerId, isPrimary: true });
