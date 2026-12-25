import { waitFor } from '@testing-library/angular';
import { expect, onTestFinished, vi } from 'vitest';
import { tooltipAnatomy } from '@cocokits/machines/tooltip';
import { bubble } from './queries';

/**
 * jsdom has no Popover API and rejects the `:modal` selector the portal asks. Stubs both (and the visible state of an open popover) for one test;
 * call it in `beforeEach` and `vi.restoreAllMocks()` in `afterEach`. Nothing else is faked.
 */
export function stubOverlayApis(): void {
  const matches = Object.getOwnPropertyDescriptor(Element.prototype, 'matches')?.value as (
    this: Element,
    selector: string,
  ) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    return selector === ':modal' ? false : matches.call(this, selector);
  });
  // jsdom hides `[popover]` until it is open; the stub opens it the way the user-agent style would show it.
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLElement.prototype.hidePopover = vi.fn();
}

/**
 * jsdom has no layout. Gives one test a 1024 by 768 viewport, the `#host` trigger at (200, 300) sized 100 by 40
 * and a 50 by 20 bubble, so the real positioning code writes `left` and `top`. With side `top`, the trigger gives
 * (225, 280) and a point gives (x - 25, y - 20). Undone when the test ends.
 */
export function stubGeometry(): void {
  const isBubble = (element: Element): boolean => element.classList.contains(tooltipAnatomy.classes.content);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.id === 'host') return new DOMRect(200, 300, 100, 40);
    return isBubble(this) ? new DOMRect(0, 0, 50, 20) : new DOMRect();
  });
  const define = (target: object, name: string, value: (element: Element) => number): void => {
    const before = Object.getOwnPropertyDescriptor(target, name);
    Object.defineProperty(target, name, {
      configurable: true,
      get(this: Element) {
        return value(this);
      },
    });
    onTestFinished(() => {
      if (before) Object.defineProperty(target, name, before);
      else Reflect.deleteProperty(target, name);
    });
  };
  define(document.documentElement, 'clientWidth', () => 1024);
  define(document.documentElement, 'clientHeight', () => 768);
  define(HTMLElement.prototype, 'offsetWidth', (element) => (isBubble(element) ? 50 : 0));
  define(HTMLElement.prototype, 'offsetHeight', (element) => (isBubble(element) ? 20 : 0));
}

/** Resolves once the positioning code has written these `left` and `top` on the tooltip content. */
export const placedAt = (left: number, top: number): Promise<void> =>
  waitFor(() => {
    expect({ left: bubble()?.style.left, top: bubble()?.style.top }).toEqual({
      left: `${String(left)}px`,
      top: `${String(top)}px`,
    });
  });
