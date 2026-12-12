// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/vue/table import safety', () => {
  it('imports in plain Node, without window or document, and exports the parts and the helpers', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    for (const name of [
      'TableRoot',
      'provideTableConfig',
      'useTableData',
      'compareValues',
      'textMatcher',
      'filterTableRows',
      'pageTableRows',
      'queryTableRows',
      'toTableCsv',
      'sortRows',
    ]) {
      expect(entry).toHaveProperty(name);
    }
  });

  it('sorts and queries rows with the exported helpers', async () => {
    const { queryTableRows, sortRows } = await import('../index');
    const rows = [{ id: 'b' }, { id: 'a' }];
    expect(sortRows(rows, { column: 'id', direction: 'ascending' }).map((row) => row.id)).toEqual(['a', 'b']);
    const query = { sort: null, filterText: 'a', columnFilters: [], pageIndex: 0, pageSize: undefined };
    expect(queryTableRows(rows, query, { locale: 'en-US' }).length).toBe(1);
  });
});
