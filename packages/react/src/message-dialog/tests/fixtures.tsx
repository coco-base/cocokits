import { act, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { StrictMode, useEffect, type ReactElement, type ReactNode } from 'react';
import { MessageDialogProvider, useMessageDialog, type MessageDialogApi } from '../index';

/** The native focusing steps: an `autofocus` element or the first control, but none in `inert` content. */
function focusFirstControl(dialog: HTMLDialogElement): void {
  const controls = dialog.querySelectorAll<HTMLElement>('[autofocus], a[href], button, input, select, textarea');
  [...controls].find((control) => !control.closest('[inert]'))?.focus();
}

/**
 * jsdom has no top layer and no modal `dialog`: emulate `:modal` (a dialog with `data-modal`), `showPopover` (the
 * portal host), `showModal` (opens the dialog, marks it modal and moves focus the way the native focusing steps
 * do), `show` (opens it non-modal) and `close` (closes it and fires `close`). Call it in `beforeEach`; `vi.restoreAllMocks()` in `afterEach`
 * undoes the spy. The inert page is not emulated.
 */
export function stubTopLayer(): void {
  // jsdom has no layout: the page counts as scrolling, because the scroll lock does nothing for a page that fits.
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2000 });
  const matches = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return matches.call(this, selector);
  });
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    if (!this.isConnected) throw new DOMException('Not connected', 'InvalidStateError');
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
    focusFirstControl(this);
  };
  HTMLDialogElement.prototype.show = function (this: HTMLDialogElement) {
    if (!this.isConnected) throw new DOMException('Not connected', 'InvalidStateError');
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

/** A pointer press that lands on the dialog element itself: with a position outside its box it is the backdrop. */
export function pressOn(target: HTMLElement, at: { clientX: number; clientY: number }): void {
  target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, ...at }));
}

/** Gives the element a box, so a press can be inside or outside it. */
export function boxAt(element: HTMLElement): void {
  element.getBoundingClientRect = () => new DOMRect(100, 100, 200, 200);
}

/** A running CSS animation of 300 ms as `getAnimations()` returns it: the exit animation presence waits for. */
export function cssAnimation(finished: Promise<unknown>): Animation {
  return {
    finished,
    animationName: 'exit',
    playState: 'running',
    effect: { getComputedTiming: () => ({ endTime: 300 }) },
  } as unknown as Animation;
}

/** The functions `useMessageDialog()` gave to the last `Grab` that rendered. */
export const holder: { dialogs: MessageDialogApi | null } = { dialogs: null };

/** Reads the hook below the provider, as a component of the app would. */
export function Grab(): null {
  const dialogs = useMessageDialog();
  useEffect(() => {
    holder.dialogs = dialogs;
  });
  return null;
}

/** A provider with a `Grab` below it, in StrictMode, around the extra content. */
export function Provider({ children }: { readonly children?: ReactNode }): ReactElement {
  return (
    <StrictMode>
      <button>before</button>
      <MessageDialogProvider>
        <Grab />
        {children}
      </MessageDialogProvider>
    </StrictMode>
  );
}

/** The functions of the mounted provider. */
export function api(): MessageDialogApi {
  if (!holder.dialogs) throw new Error('no provider mounted');
  return holder.dialogs;
}

/** Calls `run` inside `act` and returns what it returned (a Promise of the answer). */
export function call(run: (dialogs: MessageDialogApi) => Promise<unknown>): Promise<unknown> {
  let promise!: Promise<unknown>;
  act(() => {
    promise = run(api());
  });
  return promise;
}

/** Runs the queued microtasks inside `act`: the answer of a closed dialog is reported in one. */
export const flush = (): Promise<void> => act(() => Promise.resolve());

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
