import { DestroyRef, ElementRef, afterEveryRender, inject } from '@angular/core';
import { isFocused } from '@cocokits/cdk/focus';

/**
 * Whether the focus is in an element at the end of its `focusout`. A blur handler of the app can enable the control and
 * focus it again between the `blur` and the `focusout` of the browser: the `focusin` then came first. When the window
 * loses the focus, its element stays the active one, and this is `false`.
 *
 * @param element - The host of the control.
 * @returns Whether the control shows the focus.
 * @internal
 */
export function holdsFocus(element: Element): boolean {
  return element.matches(':focus-within') && element.ownerDocument.hasFocus();
}

/** What a control tells the watch about the focus inside it. */
export interface LostFocusWatch {
  /** Call it for each `focusin` of the host. */
  focusIn(event: FocusEvent): void;
  /** Call it for each `focusout` of the host. */
  focusOut(): void;
}

/**
 * Repeats a blur that a browser does not report. Firefox and WebKit send no event when the element that has the focus
 * is removed, or is moved in the DOM in the render that disables it (a sorted row). The watch then sends `blur` and
 * `focusout` itself, so every blur handler runs once, as after Tab. Chromium reports both cases itself.
 *
 * While the focus is still on the disabled element nothing is sent, and the visit goes on when the control is enabled
 * again. Call it in the injection context of the control, once.
 *
 * @param isLocked - Whether the element that has the focus can lose it now: it is disabled, or gone because of that.
 * @returns The watch. The control gives it the focus events of its host.
 * @internal
 */
export function watchLostFocus(isLocked: (element: Element) => boolean): LostFocusWatch {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  let held: Element | null = null;
  let wasLocked = false;
  let frame: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const tellLoss = (): void => {
    if (held === null || isFocused(held)) return;
    const element = held;
    held = null;
    if (element.isConnected) element.dispatchEvent(new FocusEvent('blur', { composed: true }));
    // An element that is gone cannot tell the control: the host does.
    (element.isConnected ? element : host).dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
  };
  /**
   * An element that is still in the document waits for the next frame. A browser takes the focus from it by then. It
   * can also have reported nothing yet: an app can render between the `blur` and the `focusout` of the browser.
   */
  const checkAfterFrame = (): void => {
    frame ??= requestAnimationFrame(() => {
      timer = setTimeout(() => {
        frame = undefined;
        tellLoss();
      });
    });
  };

  afterEveryRender({
    read: () => {
      if (held === null) return;
      const locked = isLocked(held);
      // The last check comes with the render that ends the lock.
      if (locked || wasLocked) {
        // Firefox and WebKit: an element that is gone gets no event any more.
        if (held.isConnected) checkAfterFrame();
        else tellLoss();
      }
      wasLocked = locked;
    },
  });
  inject(DestroyRef).onDestroy(() => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    clearTimeout(timer);
  });
  return {
    focusIn: (event) => {
      held = event.target as Element;
      wasLocked = false;
    },
    focusOut: () => {
      held = null;
    },
  };
}
