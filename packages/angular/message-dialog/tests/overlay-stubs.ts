import { vi } from 'vitest';

/** The native focusing steps: an `autofocus` element or the first control, but none in `inert` content. */
function focusFirstControl(dialog: HTMLDialogElement): void {
  const controls = dialog.querySelectorAll<HTMLElement>('[autofocus], a[href], button, input, select, textarea');
  [...controls].find((control) => !control.closest('[inert]'))?.focus();
}

/**
 * jsdom has no Popover API and no modal `dialog`. Stubs `showPopover` (shows the host), `showModal` (opens the
 * dialog and marks it `data-modal`), `show` (opens it without the mark), `close` (closes it and fires `close`, as the platform does) and the `:modal`
 * selector the portal asks. Nothing else is faked; the inert page and the top layer are not emulated. Call it in
 * `beforeEach` and `vi.restoreAllMocks()` in `afterEach`.
 */
export function stubOverlayApis(): void {
  // jsdom has no layout: the page counts as scrolling, because the scroll lock does nothing for a page that fits.
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2000 });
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
    if (!this.isConnected) throw new DOMException('Not connected', 'InvalidStateError');
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
    focusFirstControl(this);
  };
  HTMLDialogElement.prototype.show = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
    focusFirstControl(this);
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.removeAttribute('data-modal');
    this.dispatchEvent(new Event('close'));
  };
}
