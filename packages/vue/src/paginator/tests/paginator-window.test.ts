// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { nextTick, ref } from 'vue';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { example, mountView, stubOverlayBrowser } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const button = (name: string): HTMLElement => screen.getByRole('button', { name });
/** The page numbers drawn in the list, in order. */
const drawn = (): string[] =>
  screen
    .getAllByRole('button')
    .map((item) => /^Page (\d+)$/.exec(item.getAttribute('aria-label') ?? '')?.[1])
    .filter((page): page is string => page !== undefined);

describe('Paginator page window', () => {
  it('centres the window on the first draw', () => {
    mountView(() => example({ defaultPageIndex: 10 }));
    expect(drawn()).toEqual(['9', '10', '11', '12', '13']);
  });

  it('keeps the window still on a press of a visible page and moves it when the page leaves it', async () => {
    const user = userEvent.setup();
    mountView(() => example({ defaultPageIndex: 10 }));
    await user.click(button('Page 13'));
    expect(drawn()).toEqual(['9', '10', '11', '12', '13']);
    expect(button('Page 13').getAttribute('aria-current')).toBe('page');
    await user.click(button('Page 9'));
    expect(drawn()).toEqual(['9', '10', '11', '12', '13']);
    expect(button('Page 9').getAttribute('aria-current')).toBe('page');
    await user.click(button('Previous page'));
    expect(drawn()).toEqual(['6', '7', '8', '9', '10']);
  });

  it('keeps the window when the page size change keeps the page inside it', async () => {
    const user = userEvent.setup();
    mountView(() => example({ defaultPageIndex: 3, defaultPageSize: 25 }));
    expect(drawn()).toEqual(['2', '3', '4', '5', '6']);
    await user.click(screen.getByRole('combobox', { name: 'Items per page' }));
    await user.click(await screen.findByRole('option', { name: '50' }));
    expect(drawn()).toEqual(['1', '2', '3', '4', '5']);
  });

  it('keeps the window with showEdges while the page is inside it', async () => {
    const user = userEvent.setup();
    mountView(() => example({ defaultPageIndex: 10, showEdges: true }));
    const before = drawn();
    await user.click(button(`Page ${before[3] ?? ''}`));
    expect(drawn()).toEqual(before);
  });

  it('keeps the window for a page the app writes inside it and centres one outside', async () => {
    const user = userEvent.setup();
    const pageIndex = ref(0);
    mountView(() =>
      example({ pageIndex: pageIndex.value, 'onUpdate:pageIndex': (next: number) => (pageIndex.value = next) }),
    );
    expect(drawn()).toEqual(['1', '2', '3', '4', '5']);
    await user.click(button('Page 5'));
    await user.click(button('Next page'));
    expect(drawn()).toEqual(['4', '5', '6', '7', '8']);
    pageIndex.value = 5;
    await nextTick();
    expect(drawn()).toEqual(['4', '5', '6', '7', '8']);
    pageIndex.value = 0;
    await nextTick();
    expect(drawn()).toEqual(['1', '2', '3', '4', '5']);
    pageIndex.value = 20;
    await nextTick();
    expect(drawn()).toEqual(['19', '20', '21', '22', '23']);
  });

  it('keeps the edges and the window on a press of the first control', async () => {
    const user = userEvent.setup();
    mountView(() => example({ defaultPageIndex: 9, showEdges: true }));
    const before = drawn();
    expect(before).toContain('10');
    await user.click(button('First page'));
    expect(drawn()).toEqual(['1', ...before.filter((page) => page !== '1')]);
    expect(button('Page 1').getAttribute('aria-current')).toBe('page');
  });
});
