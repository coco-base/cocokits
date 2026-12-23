import { Component, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckPopoverImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
  // jsdom has no layout: the page must look taller than the window for the scroll lock to act.
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(5000);
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
});
afterEach(() => {
  vi.restoreAllMocks();
});

@Component({
  imports: [...CckPopoverImports],
  template: `
    <main>
      <button type="button" (click)="clicks.set(clicks() + 1)">page</button>
      <div style="height: 5000px"></div>
    </main>
    <button type="button" [cckPopoverTriggerFor]="popover" [modal]="modal()" [(open)]="isOpen">Share</button>
    <ng-template #popover>
      <cck-popover-content aria-label="Share this page">
        <button type="button">first</button>
        <button type="button">last</button>
      </cck-popover-content>
    </ng-template>
  `,
})
class Host {
  readonly modal = signal(true);
  readonly isOpen = signal(false);
  readonly clicks = signal(0);
}

const modes = [true, false] as const;

async function open(modal: boolean) {
  const user = userEvent.setup();
  const view = await render(Host);
  view.fixture.componentInstance.modal.set(modal);
  view.fixture.detectChanges();
  await user.click(screen.getByRole('button', { name: 'Share' }));
  const dialog = await screen.findByRole('dialog');
  return { user, view, dialog, host: view.fixture.componentInstance };
}

describe.each(modes)('Popover modal=%s', (modal) => {
  it(modal ? 'sets aria-modal on the content' : 'sets no aria-modal', async () => {
    const { dialog } = await open(modal);
    expect(dialog.getAttribute('aria-modal')).toBe(modal ? 'true' : null);
  });

  it(modal ? 'makes the page outside inert while open, and not after' : 'leaves the page usable', async () => {
    const { user, dialog } = await open(modal);
    const page = document.querySelector('main');
    expect(page?.closest('[inert]') !== null).toBe(modal);
    expect(dialog.closest('[inert]')).toBeNull();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(page?.closest('[inert]')).toBeNull();
  });

  it(modal ? 'locks the page scroll and frees it' : 'does not lock the page scroll', async () => {
    const { user } = await open(modal);
    const locked = (): boolean => document.documentElement.style.overflow === 'hidden';
    expect(locked()).toBe(modal);
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(locked()).toBe(false);
  });

  it(modal ? 'loops Tab inside the content' : 'lets Tab leave the content', async () => {
    const { user } = await open(modal);
    const [first, last] = [screen.getByRole('button', { name: 'first' }), screen.getByRole('button', { name: 'last' })];
    await waitFor(() => {
      expect(document.activeElement).toBe(first);
    });
    await user.tab({ shift: true });
    if (modal) expect(document.activeElement).toBe(last);
    else expect(document.activeElement).not.toBe(last);
    if (modal) {
      await user.tab();
      expect(document.activeElement).toBe(first);
    }
  });

  it(
    modal ? 'has the page inert while open, and a press outside closes' : 'passes a press outside to the page',
    async () => {
      const { user, host } = await open(modal);
      const page = screen.getByRole('button', { name: 'page' });
      // jsdom does not apply `inert` to a press, so the modal case reads the attribute and the close only.
      expect(page.closest('[inert]') !== null).toBe(modal);
      await user.click(page);
      await waitFor(() => {
        expect(host.isOpen()).toBe(false);
      });
      if (!modal) expect(host.clicks()).toBe(1);
    },
  );
});

describe('Popover modal changes', () => {
  it('applies a change while open at the next open', async () => {
    const { user, dialog, host, view } = await open(false);
    host.modal.set(true);
    view.fixture.detectChanges();
    expect(dialog.getAttribute('aria-modal')).toBeNull();
    expect(document.querySelector('main')?.closest('[inert]')).toBeNull();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    await user.click(screen.getByRole('button', { name: 'Share' }));
    expect((await screen.findByRole('dialog')).getAttribute('aria-modal')).toBe('true');
  });
});
