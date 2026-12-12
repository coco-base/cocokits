// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/table import safety', () => {
  it('imports in plain Node, without window or document, and exports the namespace, the parts and the helpers', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    const parts = [
      'Container',
      'Root',
      'Caption',
      'Header',
      'HeaderRow',
      'HeaderCell',
      'SortTrigger',
      'Body',
      'Row',
      'RowHeaderCell',
      'Cell',
      'ExpandTrigger',
      'DetailRow',
      'DetailCell',
      'EmptyRow',
      'EmptyCell',
      'Footer',
      'FooterRow',
      'FooterCell',
    ] as const;
    expect(Object.keys(entry).sort()).toEqual(
      [
        'Table',
        'TableConfigProvider',
        'compareValues',
        'filterTableRows',
        'pageTableRows',
        'queryTableRows',
        'sortRows',
        'textMatcher',
        'toTableCsv',
        'useTableData',
        ...parts.map((part) => `Table${part}`),
      ].sort(),
    );
    for (const part of parts) {
      expect(entry.Table[part]).toBe(entry[`Table${part}`]);
      expect(entry.Table[part].displayName).toBe(`Table.${part}`);
    }
  });

  it('sorts rows with the exported helper', async () => {
    const { sortRows } = await import('../index');
    const rows = [{ n: 'item 10' }, { n: 'item 2' }];
    expect(sortRows(rows, { column: 'n', direction: 'ascending' }).map((row) => row.n)).toEqual(['item 2', 'item 10']);
  });

  it('creates a data source on the server without a window or document', async () => {
    const { renderToString } = await import('react-dom/server');
    const { createElement } = await import('react');
    const { useTableData } = await import('../index');
    const Probe = (): ReturnType<typeof createElement> => {
      const data = useTableData({
        data: [{ n: 'b' }, { n: 'a' }],
        defaultQuery: { sort: { column: 'n', direction: 'ascending' } },
      });
      return createElement('p', null, data.rows.map((row) => row.n).join(''));
    };
    expect(renderToString(createElement(Probe))).toContain('>ab<');
  });

  it('exports the query helpers', async () => {
    const { queryTableRows, toTableCsv } = await import('../index');
    const rows = [{ n: 'b' }, { n: 'a' }];
    const query = {
      sort: { column: 'n', direction: 'ascending' as const },
      filterText: '',
      columnFilters: [],
      pageIndex: 0,
      pageSize: undefined,
    };
    expect(queryTableRows(rows, query, { locale: 'en-US' }).rows.map((row) => row.n)).toEqual(['a', 'b']);
    expect(toTableCsv(rows, [{ header: 'N', column: 'n' }])).toBe('N\r\nb\r\na\r\n');
  });
});
