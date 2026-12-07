// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/vue/paginator import safety', () => {
  it('imports in plain Node, without window or document, and exports the parts and the config', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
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
      'providePaginatorConfig',
    ]);
    // The first import compiles every part, which takes long on a busy machine.
  }, 60_000);
});
