import { Component, inject, type Provider } from '@angular/core';
import { render } from '@testing-library/angular';
import type { Observable } from 'rxjs';
import { vi } from 'vitest';
import { CckMessageDialog } from '../index';

/** The host of the service tests: an opener button and the service. */
@Component({ selector: 'md-host', template: `<button id="opener">Open</button>` })
export class Host {
  readonly dialogs = inject(CckMessageDialog);
}

/** The part of a ref the tests read, whatever its result type. */
export interface AnyRef {
  afterClosed(): Observable<unknown>;
  getState(): string;
  close(result?: never): void;
}

/** The value, or a failed test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('expected a value');
  return value;
}

export async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/** Renders the host and focuses its opener, as a click would. */
export async function setup(providers: Provider[] = []): Promise<Host> {
  const { fixture } = await render(Host, { routes: [{ path: '**', children: [] }], providers });
  must(document.getElementById('opener')).focus();
  return fixture.componentInstance;
}

/** Waits until the message dialog is in the document and open. */
export async function dialogElement(): Promise<HTMLDialogElement> {
  await vi.waitFor(() => {
    if (!document.querySelector<HTMLDialogElement>('dialog.cck-dialog__content[open] cck-message-dialog'))
      throw new Error('the dialog did not open');
  });
  return must(document.querySelector<HTMLDialogElement>('dialog.cck-dialog__content'));
}

export const part = (name: string): HTMLElement =>
  must(document.querySelector<HTMLElement>(`.cck-message-dialog__${name}`));
export const maybePart = (name: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`.cck-message-dialog__${name}`);
export const text = (selector: string): string => must(document.querySelector(selector)).textContent.trim();

/** A press on the backdrop: a pointer press on the `<dialog>` itself, outside its box. */
export function pressBackdrop(dialog: HTMLElement): void {
  dialog.getBoundingClientRect = () => new DOMRect(100, 100, 200, 200);
  dialog.dispatchEvent(
    new MouseEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, clientX: 10, clientY: 10 }),
  );
}
