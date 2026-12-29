import { deepActiveElement } from '@cocokits/cdk/focus';
import { vi } from 'vitest';

const FOCUS_EVENTS = ['focus', 'blur', 'focusin', 'focusout'] as const;

/** The macrotask in which the control hears from its fieldset observer, and the renders that follow. */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** Lets the observers, the renders and the frames after which the browser moves the focus run. */
export async function settle(): Promise<void> {
  await nextTask();
  for (let frame = 0; frame < 3; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
  await nextTask();
}

/**
 * Takes the focus to the page while nobody hears an event, as Firefox and WebKit do with a disabled element that is
 * moved in the page. jsdom does not blur an element that gets disabled, so another element takes the focus and is
 * removed.
 */
export function loseFocusUnheard(): void {
  const stop = (event: Event): void => {
    event.stopImmediatePropagation();
  };
  const other = document.body.appendChild(document.createElement('button'));
  for (const type of FOCUS_EVENTS) window.addEventListener(type, stop, true);
  other.focus();
  for (const type of FOCUS_EVENTS) window.removeEventListener(type, stop, true);
  other.remove();
}

/** Takes the focus to the page and tells it, as every browser does one frame after an element is disabled. */
export function blurToPage(): void {
  const element = deepActiveElement(document);
  loseFocusUnheard();
  element?.dispatchEvent(new FocusEvent('blur', { composed: true }));
  element?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
}

/** Like {@link blurToPage}, with the microtasks that a browser runs between its two events: Vue renders there. */
export async function blurToPageInSteps(between: () => Promise<void>): Promise<void> {
  const element = deepActiveElement(document);
  loseFocusUnheard();
  element?.dispatchEvent(new FocusEvent('blur', { composed: true }));
  await between();
  element?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
}

/** Sends the blur of a focused node while it is removed, as Chromium does. jsdom, Firefox and WebKit send nothing. */
export function blurOnRemove(): void {
  const remove = Reflect.get(Node.prototype, 'removeChild') as (this: Node, child: Node) => Node;
  vi.spyOn(Node.prototype, 'removeChild').mockImplementation(function (this: Node, child: Node) {
    if (child.contains(document.activeElement)) blurToPage();
    return remove.call(this, child);
  });
}

/** What the engines do with the focus of an element that is removed. */
export const engines = [
  { engine: 'Firefox and WebKit', prepare: (): void => undefined },
  { engine: 'Chromium', prepare: blurOnRemove },
] as const;
