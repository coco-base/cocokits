// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, ref, type Ref, type VNode } from 'vue';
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
  document.body.innerHTML = '';
});

/** The menus on the page. A search by role is slow here, because each test counts them many times. */
const menus = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[role="menu"]')];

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
  it.each(ways.flatMap((way) => (['two-way', 'unbound'] as const).map((binding) => ({ ...way, binding }))))(
    'closed by $way, $binding: each level reports its close once and stays closed on the next opening',
    async ({ act, binding }) => {
      const { menuOpen, share, more } = mountNested(binding);
      await openAll();
      await act(menuOpen);
      await settle();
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

  // The menu creates its submenus with each opening, so each opening reads the props again.
  it.each([{ open: true }, { defaultOpen: true }])(
    'opens with each opening of the menu when the page keeps %o, and reports only each close',
    async (props) => {
      const menuOpen = ref(false);
      const reports: boolean[] = [];
      const bound = { ...props, 'onUpdate:open': (next: boolean) => reports.push(next) };
      const items = (): VNode[] => [
        h(MenuSub, bound, () => [
          h(MenuSubTrigger, null, () => 'Share'),
          h(MenuSubContent, null, () => h(MenuItem, null, () => 'Email')),
        ]),
      ];
      mountView(menuView({ open: menuOpen, items }));
      for (const closes of [[false], [false, false]]) {
        menuOpen.value = true;
        await settle();
        expect(menus()).toHaveLength(2);
        menuOpen.value = false;
        await settle();
        expect(menus()).toHaveLength(0);
        expect(reports).toEqual(closes);
      }
    },
  );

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
