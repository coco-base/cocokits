// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MenuItem, MenuSub, MenuSubContent, MenuSubTrigger } from '../index';
import { provideDirection } from '@cocokits/vue-core';
import { placedRightOfAnchor, stubLayout } from '../../internal/tests/stub-layout';
import { item, menu, menuView, mountView, settle, stubOverlayBrowser, trigger } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Menu placement', () => {
  it('opens on the bottom of the trigger, aligned to its start', async () => {
    mountView(menuView({ rootProps: { defaultOpen: true } }));
    await settle();
    expect(menu()?.getAttribute('data-side')).toBe('bottom');
    expect(menu()?.getAttribute('data-align')).toBe('start');
  });

  it.each([
    ['top', 'end'],
    ['right', 'center'],
    ['left', 'start'],
    ['bottom', 'stretch'],
  ] as const)('renders the requested side %s and alignment %s', async (side, align) => {
    stubLayout(trigger);
    mountView(menuView({ rootProps: { defaultOpen: true }, contentProps: { side, align } }));
    await settle();
    expect(menu()?.getAttribute('data-side')).toBe(side);
    expect(menu()?.getAttribute('data-align')).toBe(align);
  });

  it('reports the side it flipped to when there is no room', async () => {
    // The trigger sits in the top left corner of a 1000 by 800 viewport; the content is 50 by 40 px.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return this === trigger() ? new DOMRect(0, 0, 100, 20) : new DOMRect(0, 0, 50, 40);
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(50);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40);
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1000);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(800);
    mountView(menuView({ rootProps: { defaultOpen: true }, contentProps: { side: 'top' } }));
    await settle();
    expect(menu()?.getAttribute('data-side')).toBe('bottom');
  });

  it('passes the offsets to the placement', async () => {
    stubLayout(() => document.querySelector('.cck-menu__trigger'));
    mountView(menuView({ rootProps: { defaultOpen: true }, contentProps: { side: 'bottom', sideOffset: 20 } }));
    await settle();
    const placed = menu()?.closest<HTMLElement>('[style*="top"]') ?? menu();
    expect(Number.parseFloat(placed?.style.top ?? '0')).toBeGreaterThanOrEqual(140);
  });
});

describe.each([
  ['ltr', 'left'],
  ['rtl', 'left'],
  ['ltr', 'right'],
  ['rtl', 'right'],
] as const)('Menu direction (%s)', (dir, side) => {
  it(`puts side="${side}" ${side} of the trigger`, async () => {
    stubLayout(() => document.querySelector('.cck-menu__trigger'));
    const Page = defineComponent({
      setup() {
        provideDirection(dir);
        return menuView({ rootProps: { defaultOpen: true }, contentProps: { side } });
      },
    });
    mountView(() => [h(Page)]);
    await settle();
    const content = menu();
    expect(content?.getAttribute('data-side')).toBe(side);
    expect(content === null ? undefined : placedRightOfAnchor(content)).toBe(side === 'right');
  });
});

describe.each([
  ['ltr', 'right'],
  ['rtl', 'left'],
] as const)('Submenu side (%s)', (dir, side) => {
  it(`opens at the end side and says ${side} in data-side`, async () => {
    stubLayout(() => document.querySelector('.cck-menu__sub-trigger'));
    const items = () => [
      h(MenuSub, { defaultOpen: true }, () => [
        h(MenuSubTrigger, null, () => 'Share'),
        h(MenuSubContent, null, () => h(MenuItem, null, () => 'Email')),
      ]),
    ];
    const Page = defineComponent({
      setup() {
        provideDirection(dir);
        return menuView({ rootProps: { defaultOpen: true }, items });
      },
    });
    mountView(() => [h(Page)]);
    await settle();
    expect(item('Email').closest('[role="menu"]')?.getAttribute('data-side')).toBe(side);
  });
});

describe('Menu align stretch', () => {
  it('makes the content as wide as the trigger', async () => {
    stubLayout(() => document.querySelector('.cck-menu__trigger'));
    mountView(menuView({ rootProps: { defaultOpen: true }, contentProps: { align: 'stretch' } }));
    await settle();
    expect(menu()?.getAttribute('data-align')).toBe('stretch');
    expect(menu()?.style.minWidth).toBe('var(--anchor-width)');
    expect(menu()?.style.maxWidth).toBe('var(--anchor-width)');
  });
});
