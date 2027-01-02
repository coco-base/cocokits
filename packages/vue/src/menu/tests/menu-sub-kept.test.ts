// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, ref, watch, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MenuItem, MenuSub, MenuSubContent, MenuSubTrigger } from '../index';
import { exitCount, removeExit, stubExit } from './exit-stub';
import { byId, item, menuView, mountView, press, settle, stubOverlayBrowser, trigger } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  removeExit();
  document.body.innerHTML = '';
});

/** When the page passes `true` again after a close: in the handler, or in a watcher. */
const KEEPINGS = ['in the handler', 'in a watcher before its render', 'in a watcher after its render'] as const;
/** The page can also take each report (`never`), or ignore an opening and answer a close with its first `true`. */
type Keeping = (typeof KEEPINGS)[number] | 'never' | 'only after a close';

const menus = (): number => document.querySelectorAll('[role="menu"]').length;
const openMenus = (): number => document.querySelectorAll('[role="menu"][data-state="open"]').length;

/** What the page passes at the start. */
interface Start {
  readonly share?: boolean;
  readonly keeping?: Keeping;
}

/** A menu with one submenu, whose open states the page holds. */
function setup(start: Start = {}) {
  const warnings = vi.spyOn(console, 'warn');
  const root = ref(false);
  const share = ref(start.share ?? false);
  const keeping = ref<Keeping>(start.keeping ?? 'never');
  const reports: boolean[] = [];
  const openAgain = (when: Keeping) => (): void => {
    if (keeping.value === when && !share.value) share.value = true;
  };
  watch([share, keeping], openAgain('in a watcher before its render'));
  watch([share, keeping], openAgain('in a watcher after its render'), { flush: 'post' });
  const sub = {
    // The bound `open` counts, not this one.
    defaultOpen: true,
    'onUpdate:open': (open: boolean): void => {
      reports.push(open);
      if (keeping.value === 'only after a close') share.value ||= !open;
      else share.value = open || keeping.value === 'in the handler';
    },
  };
  const items = (): VNode[] => [
    h(MenuSub, { ...sub, open: share.value }, () => [
      h(MenuSubTrigger, null, () => 'Share'),
      h(MenuSubContent, null, () => h(MenuItem, null, () => 'Email')),
    ]),
  ];
  mountView(menuView({ open: root, items }));
  const setRoot = async (open: boolean): Promise<void> => {
    root.value = open;
    await settle();
  };
  const setShare = async (open: boolean): Promise<void> => {
    share.value = open;
    await settle();
  };
  const click = async (element: HTMLElement): Promise<void> => {
    await userEvent.click(element);
    await settle();
  };
  return { reports, share, keeping, warnings, setRoot, setShare, click };
}

// A press on the trigger is not here: the press closes the submenu and the click the menu, so a page can open it between.
const closers = [
  { how: 'an item', act: (): Promise<void> => userEvent.click(item('Email')) },
  { how: 'a press outside', act: (): Promise<void> => userEvent.click(byId('after')) },
  {
    how: 'the focus that leaves it',
    act: (): Promise<void> => {
      byId('after').focus();
      return Promise.resolve();
    },
  },
];

describe.each([false, true])('a submenu that the page opens again after each close, exit animation %s', (hasExit) => {
  it.each(KEEPINGS.flatMap((keeping) => closers.map((closer) => ({ keeping, ...closer }))))(
    'opens with each opening of the menu and reports each close once: $keeping, closed by $how',
    async ({ keeping, act }) => {
      if (hasExit) stubExit();
      const { reports, warnings, click } = setup({ share: true, keeping });
      for (const closes of [[false], [false, false]]) {
        await click(trigger());
        expect(openMenus()).toBe(2);
        await act();
        await settle();
        await settle();
        expect(menus()).toBe(0);
        expect(reports).toEqual(closes);
      }
      if (hasExit) expect(exitCount()).toBeGreaterThan(0);
      expect(warnings).not.toHaveBeenCalled();
    },
  );

  it.each(closers)(
    'sends no second report to a page that answers the close with its first true: $how',
    async ({ act }) => {
      if (hasExit) stubExit();
      const { reports, share, setRoot, click } = setup({ keeping: 'only after a close' });
      await setRoot(true);
      await click(item('Share'));
      expect([openMenus(), share.value]).toEqual([2, false]);
      reports.length = 0;
      await act();
      await settle();
      expect(openMenus()).toBe(0);
      expect(share.value).toBe(true);
      expect(reports).toEqual([false]);
    },
  );
});

it('reports the close with the menu of a submenu that the page opened again before', async () => {
  const { reports, setRoot, click } = setup({ keeping: 'only after a close' });
  await setRoot(true);
  await click(item('Share'));
  await press('{Escape}');
  expect(openMenus()).toBe(2);
  expect(reports).toEqual([true, false]);
  await setRoot(false);
  expect(menus()).toBe(0);
  expect(reports).toEqual([true, false, false]);
});

describe('an open of true while the menu around the submenu plays its exit', () => {
  beforeEach(() => {
    stubExit(new Promise(() => undefined));
  });

  it('is answered with one false in each close, and a later one in the same close is refused silently', async () => {
    const { reports, share, warnings, setRoot, setShare } = setup();
    for (const end of [true, false]) {
      await setRoot(true);
      expect(openMenus()).toBe(1);
      await setRoot(false);
      reports.length = 0;
      await setShare(true);
      expect(menus()).toBeGreaterThan(0);
      expect(openMenus()).toBe(0);
      expect(reports).toEqual([false]);
      expect(share.value).toBe(false);
      await setShare(true);
      expect(openMenus()).toBe(0);
      expect(reports).toEqual([false]);
      expect(share.value).toBe(true);
      // The next opening of the menu starts with the `open` of that time.
      await setShare(end);
      await setRoot(true);
      expect(openMenus()).toBe(end ? 2 : 1);
      expect(reports).toEqual([false]);
      await setShare(false);
    }
    expect(warnings).not.toHaveBeenCalled();
  });

  it('is refused silently when the close of the submenu was reported', async () => {
    const { reports, share, setRoot, setShare, click } = setup();
    await setRoot(true);
    await click(item('Share'));
    reports.length = 0;
    await click(item('Email'));
    expect(reports).toEqual([false]);
    await setShare(true);
    expect([menus(), openMenus()]).toEqual([2, 0]);
    expect(reports).toEqual([false]);
    expect(share.value).toBe(true);
  });

  it('is answered when the submenu closed by itself before the menu', async () => {
    const { reports, setRoot, setShare, click } = setup();
    await setRoot(true);
    await click(item('Share'));
    await press('{Escape}');
    expect(openMenus()).toBe(1);
    await setRoot(false);
    reports.length = 0;
    await setShare(true);
    expect(reports).toEqual([false]);
  });

  it.each(KEEPINGS)('does not loop for a page that passes true again: %s', async (when) => {
    const { reports, keeping, warnings, setRoot, setShare } = setup();
    await setRoot(true);
    await setRoot(false);
    keeping.value = when;
    await setShare(true);
    expect([menus(), openMenus()]).toEqual([1, 0]);
    expect(reports).toEqual([false]);
    expect(warnings).not.toHaveBeenCalled();
  });
});
