import { render, screen } from '@testing-library/vue';
import { defineComponent, h, nextTick, type Component, type VNode } from 'vue';
import { vi } from 'vitest';
import { MessageDialogProvider, useMessageDialog, type MessageDialogApi } from '../index';

/** The native focusing steps: an `autofocus` element or the first control, but none in `inert` content. */
function focusFirstControl(dialog: HTMLDialogElement): void {
  const controls = dialog.querySelectorAll<HTMLElement>('[autofocus], a[href], button, input, select, textarea');
  [...controls].find((control) => !control.closest('[inert]'))?.focus();
}

/**
 * jsdom has no top layer and no modal `dialog`: emulate `:modal` (a dialog with `data-modal`), `showPopover` (the
 * portal host), `showModal` (opens the dialog, marks it modal and moves focus the way the native focusing steps
 * do), `show` (opens it non-modal) and `close` (closes it and fires `close`). Call it in `beforeEach`;
 * `vi.restoreAllMocks()` and `vi.unstubAllGlobals()` in `afterEach` undo it. The inert page is not emulated.
 */
export function stubTopLayer(): void {
  // jsdom has no layout: the page counts as scrolling, because the scroll lock does nothing for a page that fits.
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2000 });
  const matches = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return matches.call(this, selector);
  });
  HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement): void {
    this.style.display = 'block';
  };
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement): void {
    if (!this.isConnected) throw new DOMException('Not connected', 'InvalidStateError');
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
    focusFirstControl(this);
  };
  HTMLDialogElement.prototype.show = function show(this: HTMLDialogElement): void {
    if (!this.isConnected) throw new DOMException('Not connected', 'InvalidStateError');
    this.setAttribute('open', '');
    focusFirstControl(this);
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement): void {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.removeAttribute('data-modal');
    this.dispatchEvent(new Event('close'));
  };
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
  // jsdom has no layout: the Select list scrolls its highlighted option into view.
  Element.prototype.scrollIntoView = vi.fn();
}

/** A pointer press that lands on the dialog element itself: with a position outside its box it is the backdrop. */
export function pressOn(target: HTMLElement, at: { clientX: number; clientY: number }): void {
  target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, ...at }));
}

/** Gives the element a box, so a press can be inside or outside it. */
export function boxAt(element: HTMLElement): void {
  element.getBoundingClientRect = () => new DOMRect(100, 100, 200, 200);
}

/** The functions `useMessageDialog()` gave to the last `Grab` that rendered. */
export const holder: { dialogs: MessageDialogApi | null } = { dialogs: null };

/** Reads the composable below the provider, as a component of the app would. */
export const Grab = defineComponent({
  setup() {
    holder.dialogs = useMessageDialog();
    return () => null;
  },
});

/** A button, then a provider with a `Grab` below it and the extra content. */
export function providerView(extra: () => VNode | VNode[] = () => []): () => VNode[] {
  return () => [h('button', 'before'), h(MessageDialogProvider, null, () => [h(Grab), extra()])];
}

/** Mounts {@link providerView}. */
export function mountProvider(extra?: () => VNode | VNode[]): ReturnType<typeof render> {
  return render(defineComponent({ setup: () => providerView(extra) }) as Component);
}

/** The functions of the mounted provider. */
export function api(): MessageDialogApi {
  if (!holder.dialogs) throw new Error('no provider mounted');
  return holder.dialogs;
}

/** Collects what a Promise settles with, so a test can read "not yet" without awaiting. */
export function track<T>(promise: Promise<T>): {
  readonly settled: () => boolean;
  readonly value: () => T | undefined;
} {
  let done = false;
  let value: T | undefined;
  void promise.then((result) => {
    done = true;
    value = result;
  });
  return { settled: () => done, value: () => value };
}

/** Runs the queued microtasks (the answer is reported in one) and the render that follows them. */
export async function flush(): Promise<void> {
  await new Promise<void>((resolve) => {
    queueMicrotask(resolve);
  });
  await nextTick();
}

/** The open message dialog element: an `alertdialog`, or a `dialog` for the Prompt. */
export const openDialog = (): HTMLDialogElement | null =>
  screen.queryByRole<HTMLDialogElement>('alertdialog') ?? screen.queryByRole<HTMLDialogElement>('dialog');

/** The root part of the open dialog. */
export const rootPart = (): HTMLElement | null => document.querySelector<HTMLElement>('.cck-message-dialog');

/** The part with a class of the block, in the open dialog. */
export const part = (name: 'icon' | 'field' | 'cancel' | 'confirm'): HTMLElement | null =>
  document.querySelector<HTMLElement>(`.cck-message-dialog__${name}`);

/** The button part, or a failure that names it. */
export function must(name: 'cancel' | 'confirm'): HTMLElement {
  const found = part(name);
  if (!found) throw new Error(`no ${name} part`);
  return found;
}
