import { vi } from 'vitest';

/**
 * jsdom has no Popover API, no modal `dialog` and no `scrollIntoView`, and it rejects the `:modal` selector the
 * portal asks. Stubs `showPopover` (shows the host), `showModal` and `close` of a dialog (marks it `data-modal`,
 * fires `close`), `:modal` and `scrollIntoView`. Nothing else is faked; the inert page and the top layer are
 * not emulated. Call it in `beforeEach` and `vi.restoreAllMocks()` in `afterEach`.
 *
 * @returns The `scrollIntoView` spy.
 */
export function stubOverlayApis(): ReturnType<typeof vi.fn> {
  const matches = Object.getOwnPropertyDescriptor(Element.prototype, 'matches')?.value as (
    this: Element,
    selector: string,
  ) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return matches.call(this, selector);
  });
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLElement.prototype.hidePopover = vi.fn();
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.removeAttribute('data-modal');
    this.dispatchEvent(new Event('close'));
  };
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  return scrollIntoView;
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
