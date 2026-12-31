import { vi } from 'vitest';

/**
 * jsdom has no Popover API, a `dialog` without `show()` and `close()`, and rejects the `:modal` selector the portal
 * asks. Stubs all three (and the visible state of an open popover) for one test; call it in `beforeEach` and `vi.restoreAllMocks()` in `afterEach`. Nothing else is faked.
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
  HTMLDialogElement.prototype.show = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

/**
 * jsdom has no layout: gives the anchor a box with room on every side of a 1000 by 800 px viewport, and every other
 * element 50 by 40 px. `vi.restoreAllMocks()` undoes the spies.
 *
 * @param anchor - Finds the anchor of the overlay.
 */
export function stubLayout(anchor: () => Element | null): void {
  const boxOf = (element: Element): DOMRect =>
    element === anchor() ? new DOMRect(300, 300, 100, 20) : new DOMRect(0, 0, 50, 40);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return boxOf(this);
  });
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return boxOf(this).width;
  });
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
    return boxOf(this).height;
  });
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1000);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(800);
}
