import { fireEvent } from '@testing-library/angular';

/** The track box of a 200 px wide horizontal track at x = 0; jsdom has no layout. */
export function stubTrack(root: HTMLElement, box = { left: 0, top: 0, width: 200, height: 200 }): HTMLElement {
  const track = must(root.querySelector<HTMLElement>('.cck-slider__track'));
  track.getBoundingClientRect = () => ({
    ...box,
    right: box.left + box.width,
    bottom: box.top + box.height,
    x: box.left,
    y: box.top,
    toJSON: () => ({}),
  });
  track.setPointerCapture = () => undefined;
  track.releasePointerCapture = () => undefined;
  return track;
}

export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected the element to exist.');
  return value;
}

/** A pointer event with the fields jsdom's generic event lacks. */
export function pointer(
  type: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel',
  target: Element,
  init: { clientX?: number; clientY?: number; pointerId?: number; button?: number },
): void {
  const event = new MouseEvent(type.toLowerCase(), {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0,
    button: init.button ?? 0,
  });
  Object.defineProperty(event, 'pointerId', { value: init.pointerId ?? 1 });
  fireEvent(target, event);
}
