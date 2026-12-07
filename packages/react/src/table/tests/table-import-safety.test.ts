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
      ['Table', 'TableConfigProvider', 'sortRows', ...parts.map((part) => `Table${part}`)].sort(),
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
});
