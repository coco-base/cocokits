// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useEffect, useLayoutEffect, useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Menu } from '../index';
import { exitCount, removeExit, stubExit } from './exit-stub';
import { nextFrame, stubTopLayer, trigger } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  removeExit();
  document.body.innerHTML = '';
});

/** When the parent passes `true` again after a close: in the handler, or in an effect. */
const KEEPINGS = ['in the handler', 'in a layout effect', 'in an effect'] as const;
/** The parent can also take each report (`never`), or ignore an opening and answer a close with its first `true`. */
type Keeping = (typeof KEEPINGS)[number] | 'never' | 'only after a close';

/** What the parent passes. */
interface Passed {
  readonly root: boolean;
  readonly share: boolean;
  readonly keeping: Keeping;
}

/** The parent of a menu with one submenu, and the reports of the submenu. */
interface Page {
  readonly reports: (readonly [open: boolean, reason: string])[];
  passed: Passed;
  pass: (next: Partial<Passed>) => void;
}

const settle = (): Promise<void> =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
    for (let frame = 0; frame < 3; frame++) await nextFrame();
  });
const item = (name: string): HTMLElement => screen.getByRole('menuitem', { name });
const menus = (): number => document.querySelectorAll('[role="menu"]').length;
const openMenus = (): number => document.querySelectorAll('[role="menu"][data-state="open"]').length;
const closes = ({ reports }: Page): boolean[] => reports.map(([open]) => open);

async function setup(start: Partial<Passed>) {
  const errors = vi.spyOn(console, 'error');
  const passed: Passed = { root: false, share: false, keeping: 'never', ...start };
  const page: Page = { reports: [], passed, pass: () => undefined };
  function Host(): ReactElement {
    const [passed, setPassed] = useState(page.passed);
    const { root, share, keeping } = passed;
    const pass = (next: Partial<Passed>): void => {
      setPassed((last) => ({ ...last, ...next }));
    };
    useLayoutEffect(() => {
      page.passed = passed;
      page.pass = pass;
      if (keeping === 'in a layout effect' && !share) pass({ share: true });
    });
    useEffect(() => {
      if (keeping === 'in an effect' && !share) pass({ share: true });
    });
    return (
      <Menu.Root
        open={root}
        onOpenChange={(open) => {
          pass({ root: open });
        }}
      >
        <Menu.Trigger>Actions</Menu.Trigger>
        <Menu.Content>
          <Menu.Sub
            open={share}
            // The bound `open` counts, not this one.
            defaultOpen
            onOpenChange={(open, { reason }) => {
              page.reports.push([open, reason]);
              if (keeping === 'only after a close') {
                if (!open) pass({ share: true });
              } else pass({ share: open || keeping === 'in the handler' });
            }}
          >
            <Menu.SubTrigger>Share</Menu.SubTrigger>
            <Menu.SubContent>
              <Menu.Item>Email</Menu.Item>
            </Menu.SubContent>
          </Menu.Sub>
        </Menu.Content>
      </Menu.Root>
    );
  }
  render(
    <StrictMode>
      <Host />
    </StrictMode>,
  );
  await settle();
  const pass = async (next: Partial<Passed>): Promise<void> => {
    act(() => {
      page.pass(next);
    });
    await settle();
  };
  const press = async (element: HTMLElement): Promise<void> => {
    await userEvent.click(element);
    await settle();
  };
  return { page, errors, pass, press };
}

// A press on the trigger is not here: the press closes the submenu and the click the menu, so a parent can open it between.
const closers = [
  { how: 'an item', target: () => item('Email'), reason: 'parent' },
  { how: 'a press outside', target: () => document.body, reason: 'outside-press' },
];

describe.each([false, true])('a submenu that the parent opens again after each close, exit animation %s', (hasExit) => {
  it.each(KEEPINGS.flatMap((keeping) => closers.map((closer) => ({ keeping, ...closer }))))(
    'opens with each opening of the menu and reports each close once: $keeping, closed by $how',
    async ({ keeping, target, reason }) => {
      if (hasExit) stubExit();
      const { page, errors, press } = await setup({ share: true, keeping });
      for (const count of [1, 2]) {
        await press(trigger());
        expect(openMenus()).toBe(2);
        await press(target());
        await settle();
        expect(menus()).toBe(0);
        expect(page.reports).toEqual(Array.from({ length: count }, () => [false, reason]));
      }
      if (hasExit) expect(exitCount()).toBeGreaterThan(0);
      expect(errors).not.toHaveBeenCalled();
    },
  );

  it('sends no second report to a parent that answers the close with its first true', async () => {
    if (hasExit) stubExit();
    const { page, press } = await setup({ keeping: 'only after a close' });
    await press(trigger());
    await press(item('Share'));
    expect([openMenus(), page.passed.share]).toEqual([2, false]);
    page.reports.length = 0;
    await press(document.body);
    expect(menus()).toBe(0);
    expect(page.passed.share).toBe(true);
    expect(page.reports).toEqual([[false, 'outside-press']]);
  });
});

it('reports the close with the menu of a submenu that the parent opened again before', async () => {
  const { page, pass, press } = await setup({ keeping: 'only after a close' });
  await pass({ root: true });
  await press(item('Share'));
  page.reports.length = 0;
  await act(() => userEvent.keyboard('{Escape}'));
  await settle();
  expect(openMenus()).toBe(2);
  expect(page.reports).toEqual([[false, 'escape']]);
  await pass({ root: false });
  expect(menus()).toBe(0);
  expect(page.reports).toEqual([
    [false, 'escape'],
    [false, 'parent'],
  ]);
});

describe('an open of true while the menu around the submenu plays its exit', () => {
  beforeEach(() => {
    stubExit(new Promise(() => undefined));
  });

  it('is answered with one false in each close, and a later one in the same close is refused silently', async () => {
    const { page, errors, pass } = await setup({});
    for (const end of [true, false]) {
      await pass({ root: true });
      expect(openMenus()).toBe(1);
      await pass({ root: false });
      page.reports.length = 0;
      await pass({ share: true });
      expect(menus()).toBeGreaterThan(0);
      expect(openMenus()).toBe(0);
      expect(page.reports).toEqual([[false, 'parent']]);
      expect(page.passed.share).toBe(false);
      await pass({ share: true });
      expect(openMenus()).toBe(0);
      expect(closes(page)).toEqual([false]);
      expect(page.passed.share).toBe(true);
      // The next opening of the menu starts with the `open` of that time.
      await pass({ share: end });
      await pass({ root: true });
      expect(openMenus()).toBe(end ? 2 : 1);
      expect(closes(page)).toEqual([false]);
      await pass({ share: false });
    }
    expect(errors).not.toHaveBeenCalled();
  });

  it('is refused silently when the close of the submenu was reported', async () => {
    const { page, pass, press } = await setup({});
    await pass({ root: true });
    await press(item('Share'));
    page.reports.length = 0;
    await press(item('Email'));
    expect(page.reports).toEqual([[false, 'parent']]);
    await pass({ share: true });
    expect([menus(), openMenus()]).toEqual([2, 0]);
    expect(closes(page)).toEqual([false]);
    expect(page.passed.share).toBe(true);
  });

  it('is answered when the submenu closed by itself before the menu', async () => {
    const { page, pass, press } = await setup({});
    await pass({ root: true });
    await press(item('Share'));
    await act(() => userEvent.keyboard('{Escape}'));
    await settle();
    expect(openMenus()).toBe(1);
    await pass({ root: false });
    page.reports.length = 0;
    await pass({ share: true });
    expect(page.reports).toEqual([[false, 'parent']]);
  });

  it.each(KEEPINGS)('does not loop for a parent that passes true again: %s', async (keeping) => {
    const { page, errors, pass } = await setup({});
    await pass({ root: true });
    await pass({ root: false });
    await pass({ keeping, share: true });
    expect([menus(), openMenus()]).toEqual([1, 0]);
    expect(page.reports).toEqual([[false, 'parent']]);
    expect(errors).not.toHaveBeenCalled();
  });
});
