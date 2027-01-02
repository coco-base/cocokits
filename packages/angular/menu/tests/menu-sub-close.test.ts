import { Component, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckMenuImports } from '../index';
import { removeExit, stubExit } from './exit-stub';
import { stubOverlayApis } from './overlay-stubs';
import { frame, item, trigger } from './queries';

/** A menu with a submenu in a submenu. Each level has a two-way bound open state, and tells its changes to the log. */
@Component({
  imports: [...CckMenuImports],
  template: `
    <button [cckMenuTriggerFor]="menu" [(open)]="root">Actions</button>
    <ng-template #menu>
      <cck-menu-content>
        <cck-menu-item>Edit</cck-menu-item>
        <cck-menu-sub-trigger [cckMenuTriggerFor]="sub" [(open)]="share" (openChange)="log.push('share ' + $event)">
          Share
        </cck-menu-sub-trigger>
        <ng-template #sub>
          <cck-menu-sub-content>
            <cck-menu-item>Email</cck-menu-item>
            <cck-menu-sub-trigger [cckMenuTriggerFor]="deep" [(open)]="more" (openChange)="log.push('more ' + $event)">
              More
            </cck-menu-sub-trigger>
            <ng-template #deep>
              <cck-menu-sub-content><cck-menu-item>Print</cck-menu-item></cck-menu-sub-content>
            </ng-template>
          </cck-menu-sub-content>
        </ng-template>
      </cck-menu-content>
    </ng-template>
    <p>Outside</p>
  `,
})
class Host {
  readonly root = signal(false);
  readonly share = signal(false);
  readonly more = signal(false);
  readonly log: string[] = [];
}

type User = ReturnType<typeof userEvent.setup>;
const menus = (): (string | undefined)[] =>
  screen
    .queryAllByRole('menu')
    .map((menu) => document.getElementById(menu.getAttribute('aria-labelledby') ?? '')?.textContent.trim());

const closers = [
  { how: 'an item of the menu', act: (user: User): Promise<void> => user.click(item('Edit')) },
  { how: 'an item of the first submenu', act: (user: User): Promise<void> => user.click(item('Email')) },
  { how: 'an item of the last submenu', act: (user: User): Promise<void> => user.click(item('Print')) },
  { how: 'a press outside', act: (user: User): Promise<void> => user.click(screen.getByText('Outside')) },
  {
    how: 'Escape for each level',
    act: async (user: User): Promise<void> => {
      for (let level = 0; level < 3; level += 1) {
        await user.keyboard('{Escape}');
        await frame();
      }
    },
  },
  {
    how: 'the parent',
    act: (_user: User, host: Host): Promise<void> => {
      host.root.set(false);
      return Promise.resolve();
    },
  },
];

describe('Menu submenus when the menu around them closes', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    removeExit();
    vi.restoreAllMocks();
  });

  const setup = async () => {
    const errors = vi.spyOn(console, 'error');
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    const user = userEvent.setup();
    const settle = async (): Promise<void> => {
      for (let step = 0; step < 3; step += 1) {
        await fixture.whenStable();
        await frame();
      }
    };
    return { host, user, settle, errors };
  };

  it.each(closers.flatMap((closer) => [false, true].map((hasExit) => ({ ...closer, hasExit }))))(
    'each level reports once and stays closed with the next opening: $how, exit animation $hasExit',
    async ({ act, hasExit }) => {
      const exit = hasExit ? stubExit() : undefined;
      const { host, user, settle, errors } = await setup();
      await user.click(trigger());
      await settle();
      await user.click(item('Share'));
      await settle();
      await user.click(item('More'));
      await settle();
      expect(menus()).toEqual(['Actions', 'Share', 'More']);
      expect(host.log).toEqual(['share true', 'more true']);
      host.log.length = 0;

      await act(user, host);
      await settle();
      await waitFor(() => {
        expect(menus()).toEqual([]);
      });
      if (exit) expect(exit.count()).toBeGreaterThan(0);
      expect([...host.log].sort()).toEqual(['more false', 'share false']);
      expect([host.root(), host.share(), host.more()]).toEqual([false, false, false]);

      await user.click(trigger());
      await settle();
      expect(menus()).toEqual(['Actions']);
      await user.click(item('Share'));
      await settle();
      expect(menus()).toEqual(['Actions', 'Share']);
      expect(host.log.filter((entry) => entry.startsWith('more'))).toEqual(['more false']);
      expect(errors).not.toHaveBeenCalled();
    },
  );

  it('the inner one reports the close of the submenu around it, and the menu stays open', async () => {
    const { host, user, settle } = await setup();
    await user.click(trigger());
    await settle();
    await user.click(item('Share'));
    await settle();
    await user.click(item('More'));
    await settle();
    host.log.length = 0;
    item('Email').focus();
    await user.keyboard('{ArrowLeft}');
    await settle();
    expect(menus()).toEqual(['Actions']);
    expect([...host.log].sort()).toEqual(['more false', 'share false']);
    expect([host.root(), host.share(), host.more()]).toEqual([true, false, false]);
  });

  it('reports once when the parent opened every level', async () => {
    const { host, settle } = await setup();
    for (const level of [host.root, host.share, host.more]) level.set(true);
    await settle();
    expect(menus()).toEqual(['Actions', 'Share', 'More']);
    expect(host.log).toEqual([]);
    host.root.set(false);
    await settle();
    expect(host.log.sort()).toEqual(['more false', 'share false']);
    host.root.set(true);
    await settle();
    expect(menus()).toEqual(['Actions']);
  });

  it('answers one opening by the parent while the menu plays its exit, and stays closed', async () => {
    stubExit(new Promise(() => undefined));
    const { host, settle } = await setup();
    const openMenus = (): number => document.querySelectorAll('[role="menu"][data-state="open"]').length;
    host.root.set(true);
    await settle();
    host.root.set(false);
    await settle();
    host.share.set(true);
    await settle();
    expect([screen.queryAllByRole('menu').length, openMenus()]).toEqual([1, 0]);
    expect([host.log, host.share()]).toEqual([['share false'], false]);
    host.root.set(true);
    await settle();
    expect(openMenus()).toBe(1);

    // The next close of the menu starts afresh. Only the first opening during each close is answered.
    host.root.set(false);
    await settle();
    host.share.set(true);
    await settle();
    host.share.set(true);
    await settle();
    expect([host.log, host.share()]).toEqual([['share false', 'share false'], true]);
  });

  it('a closed submenu reports nothing', async () => {
    const { host, user, settle } = await setup();
    await user.click(trigger());
    await settle();
    await user.keyboard('{Escape}');
    await settle();
    expect(menus()).toEqual([]);
    expect(host.log).toEqual([]);
  });
});
