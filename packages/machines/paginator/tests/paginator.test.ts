import { describe, expect, it } from 'vitest';
import {
  PAGINATOR_DEFAULT_LABELS,
  getDisplayedPageSizeOptions,
  getPageCount,
  getPageIndexAfterPageSizeChange,
  getPageItems,
  getPageTarget,
  getPageWindowStart,
  getPaginatorProps,
  getRangeDetails,
  paginatorAnatomy,
  paginatorMeta,
  resolvePageSize,
  type PaginatorPageItem,
} from '../index';

const format = (value: number): string => `<${String(value)}>`;

describe('getPageCount', () => {
  it.each([
    { length: 237, pageSize: 10, count: 24 },
    { length: 230, pageSize: 10, count: 23 },
    { length: 0, pageSize: 10, count: 0 },
    { length: 237, pageSize: 0, count: 0 },
    { length: 237, pageSize: -5, count: 0 },
  ])('$length items of $pageSize give $count pages', ({ length, pageSize, count }) => {
    expect(getPageCount(length, pageSize)).toBe(count);
  });
});

const pageIndexes = (items: readonly PaginatorPageItem[]): (number | '…')[] =>
  items.map((item) => (item.type === 'page' ? item.pageIndex : '…'));

describe('getPageItems', () => {
  it('lists nothing for 0 pages', () => {
    expect(getPageItems(0, 0, 2, false)).toEqual([]);
    expect(getPageItems(0, 0, 2, true)).toEqual([]);
  });

  it('gives the shape of the items', () => {
    expect(getPageItems(0, 2, 1, true)).toEqual([
      { type: 'page', pageIndex: 0 },
      { type: 'page', pageIndex: 1 },
    ]);
  });

  const rows = [0, 1, 2, 3].flatMap((siblingCount) =>
    [1, 5, 7, 20].flatMap((pageCount) =>
      [0, Math.floor(pageCount / 2), pageCount - 1].flatMap((pageIndex) =>
        [false, true].map((showEdges) => ({ siblingCount, pageCount, pageIndex, showEdges })),
      ),
    ),
  );

  it.each(rows)(
    'siblingCount $siblingCount, $pageCount pages, page $pageIndex, edges $showEdges keeps its invariants',
    ({ siblingCount, pageCount, pageIndex, showEdges }) => {
      const items = getPageItems(pageIndex, pageCount, siblingCount, showEdges);
      const shown = pageIndexes(items).filter((value): value is number => value !== '…');
      const full = 2 * siblingCount + 1;
      expect(shown).toEqual([...shown].sort((a, b) => a - b));
      expect(new Set(shown).size).toBe(shown.length);
      expect(shown).toContain(pageIndex);
      expect(Math.min(...shown)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...shown)).toBeLessThanOrEqual(pageCount - 1);
      if (!showEdges) {
        expect(items).toHaveLength(Math.min(full, pageCount));
        expect(items.some((item) => item.type === 'ellipsis')).toBe(false);
        return;
      }
      expect(shown[0]).toBe(0);
      expect(shown.at(-1)).toBe(pageCount - 1);
      if (pageCount <= full + 4) {
        expect(items).toHaveLength(pageCount);
        expect(items.some((item) => item.type === 'ellipsis')).toBe(false);
      } else {
        expect(items).toHaveLength(full + 4);
      }
      // an ellipsis stands only where at least two pages are skipped
      pageIndexes(items).forEach((value, index, all) => {
        if (value !== '…') return;
        const before = all[index - 1] as number;
        const after = all[index + 1] as number;
        expect(after - before).toBeGreaterThan(2);
      });
    },
  );

  it.each([
    { pageIndex: 0, siblingCount: 2, showEdges: false, expected: [0, 1, 2, 3, 4] },
    { pageIndex: 10, siblingCount: 2, showEdges: false, expected: [8, 9, 10, 11, 12] },
    { pageIndex: 19, siblingCount: 2, showEdges: false, expected: [15, 16, 17, 18, 19] },
    { pageIndex: 0, siblingCount: 1, showEdges: true, expected: [0, 1, 2, 3, 4, '…', 19] },
    { pageIndex: 10, siblingCount: 1, showEdges: true, expected: [0, '…', 9, 10, 11, '…', 19] },
    { pageIndex: 19, siblingCount: 1, showEdges: true, expected: [0, '…', 15, 16, 17, 18, 19] },
    { pageIndex: 3, siblingCount: 1, showEdges: true, expected: [0, 1, 2, 3, 4, '…', 19] },
    { pageIndex: 4, siblingCount: 1, showEdges: true, expected: [0, '…', 3, 4, 5, '…', 19] },
    { pageIndex: 99, siblingCount: 1, showEdges: false, expected: [17, 18, 19] },
  ])(
    'page $pageIndex of 20, siblings $siblingCount, edges $showEdges',
    ({ pageIndex, siblingCount, showEdges, expected }) => {
      expect(pageIndexes(getPageItems(pageIndex, 20, siblingCount, showEdges))).toEqual(expected);
    },
  );
});

describe('still page window', () => {
  /** The adapter's memory: a press remembers the window it leads to, decided from the window on screen. */
  interface Harness {
    pageCount: number;
    siblingCount: number;
    showEdges: boolean;
    pageIndex: number;
    windowStart: number | undefined;
  }
  const view = (h: Harness) => {
    const start = getPageWindowStart(h.pageIndex, h.pageCount, h.siblingCount, h.showEdges, h.windowStart);
    return getPageItems(h.pageIndex, h.pageCount, h.siblingCount, h.showEdges, start);
  };
  const press = (h: Harness, pageIndex: number): Harness => {
    const onScreen = getPageWindowStart(h.pageIndex, h.pageCount, h.siblingCount, h.showEdges, h.windowStart);
    return {
      ...h,
      pageIndex,
      windowStart: getPageWindowStart(pageIndex, h.pageCount, h.siblingCount, h.showEdges, onScreen),
    };
  };
  const write = (h: Harness, pageIndex: number): Harness => ({ ...h, pageIndex });
  const start = (pageIndex: number, pageCount: number, siblingCount: number, showEdges: boolean): Harness => ({
    pageCount,
    siblingCount,
    showEdges,
    pageIndex,
    windowStart: undefined,
  });

  const cases = [false, true].flatMap((showEdges) =>
    [0, 1, 2, 3].flatMap((siblingCount) =>
      Array.from({ length: 31 }, (_, pageCount) => ({ showEdges, siblingCount, pageCount })),
    ),
  );

  it('gives the centred output without a window start', () => {
    for (const { showEdges, siblingCount, pageCount } of cases) {
      for (let pageIndex = 0; pageIndex < Math.max(pageCount, 1); pageIndex++) {
        const centred = getPageWindowStart(pageIndex, pageCount, siblingCount, showEdges);
        expect(getPageItems(pageIndex, pageCount, siblingCount, showEdges, centred)).toEqual(
          getPageItems(pageIndex, pageCount, siblingCount, showEdges),
        );
      }
    }
  });

  it('keeps every item when a drawn page is pressed', () => {
    for (const { showEdges, siblingCount, pageCount } of cases) {
      for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
        const before = start(pageIndex, pageCount, siblingCount, showEdges);
        const items = view(before);
        for (const item of items) {
          if (item.type === 'page') expect(view(press(before, item.pageIndex))).toEqual(items);
        }
      }
    }
  });

  it('keeps the item count and draws the new page after previous, next, first and last', () => {
    for (const { showEdges, siblingCount, pageCount } of cases) {
      for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
        const before = start(pageIndex, pageCount, siblingCount, showEdges);
        for (const next of [pageIndex - 1, pageIndex + 1, 0, pageCount - 1]) {
          if (next < 0 || next >= pageCount) continue;
          const after = view(press(before, next));
          expect(after).toHaveLength(view(before).length);
          expect(pageIndexes(after)).toContain(next);
        }
      }
    }
  });

  it('moves only when the page leaves the window (24 pages, 2 siblings, no edges)', () => {
    let h = start(3, 24, 2, false);
    expect(pageIndexes(view(h))).toEqual([1, 2, 3, 4, 5]);
    h = press(h, 4);
    expect(pageIndexes(view(h))).toEqual([1, 2, 3, 4, 5]);
    h = press(h, 5);
    expect(pageIndexes(view(h))).toEqual([1, 2, 3, 4, 5]);
    h = press(h, 6);
    expect(pageIndexes(view(h))).toEqual([4, 5, 6, 7, 8]);
    h = write(h, 5);
    expect(pageIndexes(view(h))).toEqual([4, 5, 6, 7, 8]);
    h = write(h, 0);
    expect(pageIndexes(view(h))).toEqual([0, 1, 2, 3, 4]);
  });

  it('moves a kept start back inside a smaller range', () => {
    expect(getPageWindowStart(4, 6, 2, false, 10)).toBe(1);
    expect(getPageWindowStart(0, 3, 2, false, 5)).toBe(0);
    expect(getPageWindowStart(0, 0, 2, false, 5)).toBe(0);
  });
});

describe('page size', () => {
  it.each([
    { pageIndex: 3, from: 10, to: 25, expected: 1 },
    { pageIndex: 3, from: 10, to: 5, expected: 6 },
    { pageIndex: 0, from: 10, to: 25, expected: 0 },
    { pageIndex: 3, from: 10, to: 0, expected: 3 },
  ])('index $pageIndex, size $from to $to gives $expected', ({ pageIndex, from, to, expected }) => {
    expect(getPageIndexAfterPageSizeChange(pageIndex, from, to)).toBe(expected);
  });

  it('displays the options sorted, once, with the current size', () => {
    expect(getDisplayedPageSizeOptions([50, 10, 25], 25)).toEqual([10, 25, 50]);
    expect(getDisplayedPageSizeOptions([50, 10], 30)).toEqual([10, 30, 50]);
    expect(getDisplayedPageSizeOptions([], 50)).toEqual([50]);
  });

  it.each([
    { instance: 7, config: 20, options: [5], expected: 7 },
    { instance: undefined, config: 20, options: [5], expected: 20 },
    { instance: undefined, config: undefined, options: [5, 10], expected: 5 },
    { instance: undefined, config: undefined, options: [], expected: 50 },
  ])('resolves $expected', ({ instance, config, options, expected }) => {
    expect(resolvePageSize(instance, config, options)).toBe(expected);
  });
});

describe('range', () => {
  it.each([
    { pageIndex: 0, pageSize: 10, length: 237, text: '1–10 of 237' },
    { pageIndex: 23, pageSize: 10, length: 237, text: '231–237 of 237' },
    { pageIndex: 0, pageSize: 10, length: 0, text: '0 of 0' },
    { pageIndex: 0, pageSize: 0, length: 5, text: '0 of 5' },
    { pageIndex: 30, pageSize: 10, length: 237, text: '301–310 of 237' },
  ])('prints $text', ({ pageIndex, pageSize, length, text }) => {
    const details = getRangeDetails(pageIndex, pageSize, length);
    expect(PAGINATOR_DEFAULT_LABELS.range(details)).toBe(text);
  });

  it('carries the numbers and writes through format', () => {
    const details = getRangeDetails(1, 10, 237, format);
    expect(details).toMatchObject({ start: 11, end: 20, length: 237, pageIndex: 1, pageSize: 10, pageCount: 24 });
    expect(PAGINATOR_DEFAULT_LABELS.range(details)).toBe('<11>–<20> of <237>');
    expect(PAGINATOR_DEFAULT_LABELS.page({ pageIndex: 2, page: 3, current: false, format })).toBe('Page <3>');
  });
});

describe('getPageTarget', () => {
  it.each([
    { target: 'first', pageIndex: 3, expected: 0 },
    { target: 'first', pageIndex: 0, expected: null },
    { target: 'previous', pageIndex: 3, expected: 2 },
    { target: 'previous', pageIndex: 0, expected: null },
    { target: 'next', pageIndex: 3, expected: 4 },
    { target: 'next', pageIndex: 4, expected: null },
    { target: 'next', pageIndex: 9, expected: null },
    { target: 'last', pageIndex: 3, expected: 4 },
    { target: 'last', pageIndex: 4, expected: null },
    { target: 1, pageIndex: 3, expected: 1 },
    { target: 3, pageIndex: 3, expected: null },
  ] as const)('$target from $pageIndex of 5 pages is $expected', ({ target, pageIndex, expected }) => {
    expect(getPageTarget(target, pageIndex, 5)).toBe(expected);
  });
});

describe('getPaginatorProps', () => {
  const state = { pageIndex: 0, pageCount: 3, labels: PAGINATOR_DEFAULT_LABELS, format };

  it('renders the classes of the anatomy', () => {
    const parts = getPaginatorProps(state);
    expect(parts.root.class).toBe('cck-paginator');
    expect(parts.pageSizeLabel.class).toBe('cck-paginator__page-size-label');
    expect(parts.pageSize.class).toBe('cck-paginator__page-size');
    expect(parts.rangeLabel.class).toBe('cck-paginator__range-label');
    expect(parts.controls().class).toBe('cck-paginator__controls');
    expect(parts.control('first').class).toBe('cck-paginator__first');
    expect(parts.list.class).toBe('cck-paginator__list');
    expect(parts.item(0).class).toBe('cck-paginator__item');
    expect(parts.ellipsis.class).toBe('cck-paginator__ellipsis');
    expect(Object.keys(paginatorAnatomy.classes)).toHaveLength(Object.keys(paginatorMeta.dataAttrs).length);
  });

  it('gives the roles and live region of the meta', () => {
    const parts = getPaginatorProps(state);
    expect(parts.rangeLabel).toMatchObject({ role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
    expect(paginatorMeta.roles.rangeLabel).toBe('status');
    expect(parts.pageSizeLabel['aria-hidden']).toBe('true');
    expect(parts.ellipsis['aria-hidden']).toBe('true');
  });

  it('names the navigation by the label unless the author names it', () => {
    const { controls } = getPaginatorProps(state);
    expect(controls()['aria-label']).toBe('Pagination');
    expect(controls({ 'aria-label': 'Orders' })['aria-label']).toBe('Orders');
    expect(controls({ 'aria-label': '', 'aria-labelledby': '' })['aria-label']).toBe('Pagination');
    expect(controls({ 'aria-labelledby': 'h' })).toMatchObject({ 'aria-label': undefined, 'aria-labelledby': 'h' });
  });

  it('names the controls and disables first and previous on page 0 without a native disabled', () => {
    const parts = getPaginatorProps(state);
    expect(parts.control('first')).toMatchObject({
      type: 'button',
      'aria-label': 'First page',
      'aria-disabled': 'true',
      tabIndex: -1,
      'data-disabled': '',
    });
    expect(parts.control('previous')['aria-disabled']).toBe('true');
    expect(parts.control('next')).toMatchObject({ 'aria-label': 'Next page', 'aria-disabled': undefined });
    expect(parts.control('last')['aria-label']).toBe('Last page');
    expect(parts.control('first')).not.toHaveProperty('disabled');
  });

  it('disables next and last on the last page, and on a page beyond it', () => {
    for (const pageIndex of [2, 7]) {
      const parts = getPaginatorProps({ ...state, pageIndex });
      expect(parts.control('next')['aria-disabled']).toBe('true');
      expect(parts.control('last')['data-disabled']).toBe('');
      expect(parts.control('first')['aria-disabled']).toBeUndefined();
    }
  });

  it('marks the current item', () => {
    const parts = getPaginatorProps({ ...state, pageIndex: 1 });
    expect(parts.item(1)).toMatchObject({
      'aria-label': 'Page <2>',
      'aria-current': 'page',
      'data-current': '',
      'aria-disabled': undefined,
    });
    expect(parts.item(0)).toMatchObject({ 'aria-current': undefined, 'data-current': undefined });
  });

  it('disables every control and item, the current one too, and the root', () => {
    const parts = getPaginatorProps({ ...state, pageIndex: 1, disabled: true });
    expect(parts.root['data-disabled']).toBe('');
    for (const control of ['first', 'previous', 'next', 'last'] as const) {
      expect(parts.control(control)).toMatchObject({ 'aria-disabled': 'true', tabIndex: -1, 'data-disabled': '' });
    }
    expect(parts.item(1)).toMatchObject({
      'aria-disabled': 'true',
      tabIndex: -1,
      'data-disabled': '',
      'data-current': '',
    });
    expect(getPaginatorProps(state).root['data-disabled']).toBeUndefined();
  });
});
