import { afterRenderEffect, Component, effect, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckMenuImports } from '../index';
import { removeExit, stubExit } from './exit-stub';
import { stubOverlayApis } from './overlay-stubs';
import { frame, item, trigger } from './queries';

/** How the parent keeps the submenu open: always `true`, or `true` again after each report. */
const KEEPINGS = ['a fixed true', 'an effect before its render', 'an effect after its render'] as const;
type Keeping = (typeof KEEPINGS)[number];

/** A menu with one submenu that the parent keeps open, or that only the user opens. */
@Component({
  imports: [...CckMenuImports],
  template: `
    <button [cckMenuTriggerFor]="menu" [(open)]="root">Actions</button>
    <ng-template #menu>
      <cck-menu-content>
        <cck-menu-sub-trigger [cckMenuTriggerFor]="sub" [open]="share()" (openChange)="onOpen($event)">
          Share
        </cck-menu-sub-trigger>
        <ng-template #sub>
          <cck-menu-sub-content><cck-menu-item>Email</cck-menu-item></cck-menu-sub-content>
        </ng-template>
      </cck-menu-content>
    </ng-template>
  `,
})
class Host {
  readonly root = signal(false);
  readonly share = signal(true);
  readonly keeping = signal<Keeping | 'nothing' | 'its first true after a close'>('a fixed true');
  readonly reports: boolean[] = [];

  constructor() {
    const openAgain = (when: Keeping) => (): void => {
      if (this.keeping() === when && !this.share()) this.share.set(true);
    };
    effect(openAgain('an effect before its render'));
    afterRenderEffect({ write: openAgain('an effect after its render') });
  }

  protected onOpen(open: boolean): void {
    this.reports.push(open);
    if (this.keeping() === 'its first true after a close') {
      if (!open) this.share.set(true);
    } else if (this.keeping() !== 'a fixed true') this.share.set(open);
  }
}

const openMenus = (): number => document.querySelectorAll('[role="menu"][data-state="open"]').length;
const menus = (): number => document.querySelectorAll('[role="menu"]').length;

async function setup(keeping: Host['keeping'] extends () => infer K ? K : never) {
  const errors = vi.spyOn(console, 'error');
  const { fixture } = await render(Host);
  const host = fixture.componentInstance;
  host.keeping.set(keeping);
  if (keeping === 'nothing' || keeping === 'its first true after a close') host.share.set(false);
  const settle = async (): Promise<void> => {
    for (let step = 0; step < 3; step += 1) {
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 15));
      await frame();
    }
  };
  const setRoot = async (open: boolean): Promise<void> => {
    host.root.set(open);
    await settle();
  };
  await settle();
  return { host, errors, settle, setRoot, user: userEvent.setup() };
}

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  removeExit();
  vi.restoreAllMocks();
});

describe.each([false, true])('a submenu that the parent keeps open, exit animation %s', (hasExit) => {
  it.each(KEEPINGS)('opens with each opening of the menu and reports each close once: %s', async (keeping) => {
    const exit = hasExit ? stubExit() : undefined;
    const { host, errors, settle, user } = await setup(keeping);
    for (const [closes, pressed] of [
      [[false], () => item('Email')],
      [[false, false], () => document.body],
    ] as const) {
      await user.click(trigger());
      await settle();
      expect(openMenus()).toBe(2);
      await user.click(pressed());
      await settle();
      expect(menus()).toBe(0);
      expect(host.reports).toEqual(closes);
    }
    if (exit) expect(exit.count()).toBeGreaterThan(0);
    expect(errors).not.toHaveBeenCalled();
  });
});

describe('a menu that opens again during its exit animation', () => {
  let endExit = (): void => undefined;
  beforeEach(() => {
    stubExit(
      new Promise((resolve) => {
        endExit = resolve;
      }),
    );
  });

  it.each(KEEPINGS)('opens a submenu that the parent keeps open: %s', async (keeping) => {
    const { host, errors, settle, setRoot } = await setup(keeping);
    await setRoot(true);
    expect(openMenus()).toBe(2);
    await setRoot(false);
    expect([menus(), openMenus()]).toEqual([2, 0]);
    await setRoot(true);
    endExit();
    await settle();
    expect(openMenus()).toBe(2);
    expect(host.reports).toEqual([false]);
    await setRoot(false);
    expect(menus()).toBe(0);
    expect(host.reports).toEqual([false, false]);
    expect(errors).not.toHaveBeenCalled();
  });

  it.each(KEEPINGS.slice(1))(
    'answers a parent that opens a closed submenu again and again once: %s',
    async (keeping) => {
      const { host, errors, settle, setRoot } = await setup('nothing');
      await setRoot(true);
      await setRoot(false);
      host.keeping.set(keeping);
      await settle();
      expect([menus(), openMenus()]).toEqual([1, 0]);
      expect(host.reports).toEqual([false]);
      expect(errors).not.toHaveBeenCalled();
    },
  );

  it('opens no submenu whose parent took the close', async () => {
    const { host, settle, setRoot, user } = await setup('nothing');
    await setRoot(true);
    await user.click(item('Share'));
    await settle();
    expect(openMenus()).toBe(2);
    await setRoot(false);
    expect([menus(), openMenus()]).toEqual([2, 0]);
    await setRoot(true);
    endExit();
    await settle();
    expect(openMenus()).toBe(1);
    expect(host.reports).toEqual([true, false]);
  });

  // The submenu starts with `open` at each opening of its menu, so the true counts from then on and needs no report.
  it('keeps a submenu closed until the menu opens again, for a parent that answers the close with its first true', async () => {
    const { host, errors, settle, setRoot, user } = await setup('its first true after a close');
    await setRoot(true);
    await user.click(item('Share'));
    await settle();
    expect(openMenus()).toBe(2);
    expect(host.share()).toBe(false);
    await setRoot(false);
    expect([menus(), openMenus()]).toEqual([2, 0]);
    expect(host.share()).toBe(true);
    expect(host.reports).toEqual([true, false]);
    await setRoot(true);
    endExit();
    await settle();
    expect(openMenus()).toBe(2);
    expect(host.reports).toEqual([true, false]);
    expect(errors).not.toHaveBeenCalled();
  });

  it('opens no submenu that the user opened over a fixed false', async () => {
    const { host, settle, setRoot, user } = await setup('a fixed true');
    host.share.set(false);
    await setRoot(true);
    await user.click(item('Share'));
    await settle();
    expect(openMenus()).toBe(2);
    await setRoot(false);
    await setRoot(true);
    endExit();
    await settle();
    expect(openMenus()).toBe(1);
    expect(host.reports).toEqual([true, false]);
  });
});
