import { Component, inject, input, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckMessageDialog } from '../../message-dialog';
import { CckDialogImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

/** Two dialogs next to each other, and one inside the first. None has a trigger. */
@Component({
  imports: [...CckDialogImports],
  template: `
    <button (click)="first.set(true)">Start</button>
    <button>Page</button>
    <ng-template cckDialog [(open)]="first" [closePredicate]="mayCloseFirst">
      <dialog cckDialogContent aria-label="first">
        <button (click)="first.set(false); next.set(true)">Close this and open the next</button>
        <button (click)="ask()">Close this and ask</button>
        <form method="dialog"><button>Submit</button></form>
        <ng-template cckDialog [(open)]="inner">
          <dialog cckDialogContent aria-label="inner"><button>in inner</button></dialog>
        </ng-template>
      </dialog>
    </ng-template>
    <ng-template cckDialog [(open)]="next" [modal]="nextModal()" [disableClose]="nextStays()">
      <dialog cckDialogContent aria-label="next"><button>in next</button></dialog>
    </ng-template>
  `,
})
class Page {
  readonly nextModal = input(true);
  readonly nextStays = input(false);
  readonly refuseFirst = input(false);
  readonly first = signal(false);
  readonly inner = signal(false);
  readonly next = signal(false);
  private readonly messages = inject(CckMessageDialog);
  readonly mayCloseFirst = (): boolean => !this.refuseFirst();

  ask(): void {
    void this.messages.confirm({ title: 'Sure?', description: 'It is gone then.' });
    this.first.set(false);
  }
}

const button = (name: string): HTMLElement => screen.getByRole('button', { name });

const becomes = (...names: (string | null)[]): Promise<void> =>
  waitFor(() => {
    const open = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')];
    expect(open.map((element) => element.getAttribute('aria-label')).sort()).toEqual([...names].sort());
    expect(document.querySelectorAll('[popover]')).toHaveLength(names.length);
  });

const focused = (name: string): Promise<void> =>
  waitFor(() => {
    expect(document.activeElement).toBe(button(name));
  });

/** Renders the page and opens the first dialog. */
async function start(inputs: { nextModal?: boolean; nextStays?: boolean; refuseFirst?: boolean } = {}): Promise<Page> {
  const { fixture } = await render(Page, { inputs });
  await userEvent.click(button('Start'));
  await becomes('first');
  return fixture.componentInstance;
}

describe('a dialog that opens while another one closes', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('replaces the first dialog in the same handler, and gives the focus back to the opener of the first', async () => {
    await start();
    await userEvent.click(button('Close this and open the next'));
    await becomes('next');
    expect(screen.getByRole('dialog', { name: 'next' }).matches(':modal')).toBe(true);
    await focused('in next');
    await userEvent.keyboard('{Escape}');
    await becomes();
    await focused('Start');
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('takes the place of an inner dialog', async () => {
    const page = await start();
    page.inner.set(true);
    await becomes('first', 'inner');
    await focused('in inner');
    page.inner.set(false);
    page.next.set(true);
    await becomes('first', 'next');
    await focused('in next');
    await userEvent.keyboard('{Escape}');
    await becomes('first');
    await focused('Close this and open the next');
  });

  it('stays when the dialog that had the focus closes later', async () => {
    const page = await start();
    page.next.set(true);
    await becomes('first', 'next');
    page.first.set(false);
    await becomes('next');
    await focused('in next');
    await userEvent.keyboard('{Escape}');
    await becomes();
    await focused('Start');
  });

  it('opens above a first dialog that refuses to close', async () => {
    const page = await start({ refuseFirst: true });
    page.next.set(true);
    await becomes('first', 'next');
    await focused('in next');
    const first = screen.getByRole<HTMLDialogElement>('dialog', { name: 'first' });
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    first.close();
    await waitFor(() => {
      expect(first.open).toBe(true);
    });
    // The first one goes back below the next one, which keeps the focus.
    expect(showModal.mock.contexts.map((element) => (element as Element).getAttribute('aria-label'))).toEqual([
      'first',
      'next',
    ]);
    await focused('in next');
    await becomes('first', 'next');
  });

  it('works for a message dialog', async () => {
    await start();
    await userEvent.click(button('Close this and ask'));
    await becomes(null);
    await userEvent.keyboard('{Escape}');
    await becomes();
    await focused('Start');
  });

  it('works for a next dialog that is not modal', async () => {
    await start({ nextModal: false });
    await userEvent.click(button('Close this and open the next'));
    await becomes('next');
    await focused('in next');
    expect(screen.getByRole('dialog', { name: 'next' }).matches(':modal')).toBe(false);
  });

  it('goes away with the dialog it is declared in', async () => {
    const page = await start();
    page.inner.set(true);
    await becomes('first', 'inner');
    page.first.set(false);
    await becomes();
    await focused('Start');
  });

  it('lets the focus go to the page when a press outside a dialog that is not modal does not close it', async () => {
    const page = await start({ nextModal: false, nextStays: true });
    page.first.set(false);
    await becomes();
    page.next.set(true);
    await focused('in next');
    await userEvent.click(button('Page'));
    await new Promise((resolve) => setTimeout(resolve, 50));
    await becomes('next');
    expect(document.activeElement).toBe(button('Page'));
  });
});
