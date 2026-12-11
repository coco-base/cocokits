// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/paginator import safety', () => {
  it('imports in plain Node, without window or document, and exports the namespace and the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'Paginator',
      'PaginatorConfigProvider',
      'PaginatorControls',
      'PaginatorEllipsis',
      'PaginatorFirst',
      'PaginatorItem',
      'PaginatorLast',
      'PaginatorList',
      'PaginatorNext',
      'PaginatorPageSize',
      'PaginatorPageSizeLabel',
      'PaginatorPrevious',
      'PaginatorRangeLabel',
      'PaginatorRoot',
    ]);
    expect(entry.Paginator.Root).toBe(entry.PaginatorRoot);
    expect(entry.Paginator.Item).toBe(entry.PaginatorItem);
    expect(Object.keys(entry.Paginator)).toHaveLength(12);
    expect(entry.PaginatorRoot.displayName).toBe('Paginator.Root');
    expect(entry.PaginatorPageSizeLabel.displayName).toBe('Paginator.PageSizeLabel');
  });
});
