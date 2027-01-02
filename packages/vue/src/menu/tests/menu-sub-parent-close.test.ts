// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, ref, watch, type Ref, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MENU_SUB_OPEN_DELAY_MS } from '@cocokits/machines/menu';
import { MenuItem, MenuSub, MenuSubContent, MenuSubTrigger } from '../index';
import { byId, item, menuView, mountView, open, press, settle, stubOverlayBrowser, trigger } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  vi.useRealTimers();
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
  document.body.innerHTML = '';
});

/** The menus on the page. A search by role is slow here, because each test counts them many times. */
const menus = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[role="menu"]')];

const openMenus = (): number => document.querySelectorAll('[role="menu"][data-state="open"]').length;

/** How often the exit of a closed element was waited for. */
let exits = 0;
/** Every closed element plays an exit animation of 10 ms, or until `end` is done. */
function stubExit(end?: Promise<void>): void {
  exits = 0;
  Element.prototype.getAnimations = function (this: Element) {
    if (this.getAttribute('data-state') !== 'closed') return [];
    exits += 1;
    const finished = end ?? new Promise((resolve) => setTimeout(resolve, 10));
    const effect = { getComputedTiming: () => ({ endTime: 10 }) };
    return [{ animationName: 'exit', playState: 'running', effect, finished } as unknown as Animation];
  };
}

/** How the page binds the `open` of each submenu. */
type Binding = 'two-way' | 'unbound' | 'undefined';

/** One submenu with its bound state and what it reported. */
interface Level {
  readonly open: Ref<boolean>;
  readonly reports: boolean[];
}

const level = (): Level => ({ open: ref(false), reports: [] });
const bind = ({ open: state, reports }: Level, binding: Binding): Record<string, unknown> => ({
  ...(binding !== 'unbound' && { open: binding === 'two-way' ? state.value : undefined }),
  'onUpdate:open': (next: boolean) => {
    reports.push(next);
    state.value = next;
  },
});

/** A menu with the submenu Share, which holds the submenu More. */
function mountNested(binding: Binding = 'two-way') {
  const menuOpen = ref(false);
  const levels = { share: level(), more: level() };
  const items = (): VNode[] => [
    h(MenuItem, null, () => 'Edit'),
    h(MenuSub, bind(levels.share, binding), () => [
      h(MenuSubTrigger, null, () => 'Share'),
      h(MenuSubContent, null, () => [
        h(MenuItem, null, () => 'Email'),
        h(MenuSub, bind(levels.more, binding), () => [
          h(MenuSubTrigger, null, () => 'More'),
          h(MenuSubContent, null, () => h(MenuItem, null, () => 'Print')),
        ]),
      ]),
    ]),
  ];
  mountView(menuView({ open: menuOpen, items }));
  return { menuOpen, ...levels };
}

/** Opens the menu and both submenus with the keyboard. */
async function openAll(): Promise<void> {
  await open();
  await press('{ArrowDown}');
  await press('{ArrowRight}');
  await press('{ArrowDown}');
  await press('{ArrowRight}');
  expect(menus()).toHaveLength(3);
}

/** What closes the whole menu while both submenus are open. */
const ways: readonly { readonly way: string; readonly act: (menuOpen: Ref<boolean>) => unknown }[] = [
  { way: 'an item of the inner submenu', act: () => userEvent.click(item('Print')) },
  { way: 'a press outside', act: () => userEvent.click(byId('after')) },
  {
    way: 'the focus that leaves it',
    act: () => {
      byId('after').focus();
    },
  },
  { way: 'a press on the trigger', act: () => userEvent.click(trigger()) },
  { way: 'the parent', act: (menuOpen) => (menuOpen.value = false) },
];

describe('a submenu whose parent menu closes', () => {
  it.each(
    ways.flatMap((way) => [
      { ...way, binding: 'two-way' as const, hasExit: false },
      { ...way, binding: 'unbound' as const, hasExit: false },
      { ...way, binding: 'two-way' as const, hasExit: true },
    ]),
  )(
    'closed by $way, $binding, exit animation $hasExit: each level reports its close once and stays closed on the next opening',
    async ({ act, binding, hasExit }) => {
      if (hasExit) stubExit();
      const { menuOpen, share, more } = mountNested(binding);
      await openAll();
      await act(menuOpen);
      await settle();
      if (hasExit) expect(exits).toBeGreaterThan(0);
      expect(menus()).toHaveLength(0);
      expect(share.reports).toEqual([true, false]);
      expect(more.reports).toEqual([true, false]);
      menuOpen.value = true;
      await settle();
      expect(menus()).toHaveLength(1);
      expect(share.reports).toEqual([true, false]);
      expect(more.reports).toEqual([true, false]);
    },
  );

  it.each(['two-way', 'unbound', 'undefined'] as const)(
    'reports nothing for a closed submenu, open: %s',
    async (binding) => {
      const { menuOpen, share, more } = mountNested(binding);
      await open();
      await press('{ArrowDown}');
      await press('{ArrowRight}');
      await press('{ArrowLeft}');
      expect(share.reports).toEqual([true, false]);
      menuOpen.value = false;
      await settle();
      expect(share.reports).toEqual([true, false]);
      expect(more.reports).toEqual([]);
    },
  );

  it('the inner one reports the close of the submenu around it, and the menu stays open', async () => {
    const { menuOpen, share, more } = mountNested();
    await openAll();
    item('Email').focus();
    await press('{ArrowLeft}');
    expect(menus()).toHaveLength(1);
    expect(menuOpen.value).toBe(true);
    expect(share.reports).toEqual([true, false]);
    expect(more.reports).toEqual([true, false]);
  });

  it('does not open from a pointer on its trigger while the menu plays its exit', async () => {
    const { menuOpen, share } = mountNested();
    await open();
    const [content] = menus();
    content.getAnimations = () => [
      {
        finished: new Promise(() => undefined),
        animationName: 'exit',
        playState: 'running',
        effect: { getComputedTiming: () => ({ endTime: 300 }) },
      } as unknown as Animation,
    ];
    const shareTrigger = item('Share');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    menuOpen.value = false;
    await vi.advanceTimersByTimeAsync(0);
    expect(shareTrigger.isConnected).toBe(true);
    await user.hover(shareTrigger);
    await vi.advanceTimersByTimeAsync(MENU_SUB_OPEN_DELAY_MS);
    expect(share.reports).toEqual([]);
  });
});

/** How the page keeps the submenu open: it passes `true` always, or again after each report and its render. */
type Keeping = { readonly open: true } | { readonly defaultOpen: true } | { readonly keepsOpen: true };
const keepings: readonly Keeping[] = [{ open: true }, { defaultOpen: true }, { keepsOpen: true }];

/** A menu with one submenu that the page keeps open. */
function mountKept(props: Keeping | Readonly<Record<string, never>>) {
  const menuOpen = ref(false);
  const subOpen = ref(true);
  const reports: boolean[] = [];
  watch(
    subOpen,
    () => {
      subOpen.value = true;
    },
    { flush: 'post' },
  );
  const items = (): VNode[] => {
    const bound = 'keepsOpen' in props ? { open: subOpen.value } : props;
    const onOpen = (next: boolean): void => {
      reports.push(next);
      subOpen.value = next;
    };
    return [
      h(MenuSub, { ...bound, 'onUpdate:open': onOpen }, () => [
        h(MenuSubTrigger, null, () => 'Share'),
        h(MenuSubContent, null, () => h(MenuItem, null, () => 'Email')),
      ]),
    ];
  };
  mountView(menuView({ open: menuOpen, items }));
  return { menuOpen, reports };
}

describe('a submenu that the page keeps open', () => {
  it.each(keepings.flatMap((props) => [false, true].map((hasExit) => ({ props, hasExit }))))(
    'opens with each opening of the menu, and reports only each close: $props, exit animation $hasExit',
    async ({ props, hasExit }) => {
      if (hasExit) stubExit();
      const { menuOpen, reports } = mountKept(props);
      for (const closes of [[false], [false, false]]) {
        menuOpen.value = true;
        await settle();
        expect(openMenus()).toBe(2);
        menuOpen.value = false;
        await settle();
        expect(menus()).toHaveLength(0);
        expect(reports).toEqual(closes);
      }
    },
  );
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
  const closeAndOpen = async (menuOpen: Ref<boolean>): Promise<void> => {
    const shown = menus().length;
    menuOpen.value = false;
    await settle();
    expect(menus()).toHaveLength(shown);
    expect(openMenus()).toBe(0);
    menuOpen.value = true;
    await settle();
    endExit();
    await settle();
  };

  it.each(keepings)('opens a submenu that the page keeps open: %o', async (props) => {
    const { menuOpen, reports } = mountKept(props);
    menuOpen.value = true;
    await settle();
    await closeAndOpen(menuOpen);
    expect(openMenus()).toBe(2);
    expect(reports).toEqual([false]);
    menuOpen.value = false;
    await settle();
    expect(menus()).toHaveLength(0);
    expect(reports).toEqual([false, false]);
  });

  it('opens no submenu whose page took the close', async () => {
    const { menuOpen, share, more } = mountNested();
    await openAll();
    await closeAndOpen(menuOpen);
    expect(openMenus()).toBe(1);
    expect(share.reports).toEqual([true, false]);
    expect(more.reports).toEqual([true, false]);
  });

  it('opens no submenu that only the user opened', async () => {
    const { menuOpen, reports } = mountKept({});
    menuOpen.value = true;
    await settle();
    await userEvent.click(item('Share'));
    await settle();
    expect(openMenus()).toBe(2);
    await closeAndOpen(menuOpen);
    expect(openMenus()).toBe(1);
    expect(reports).toEqual([true, false]);
  });
});
