import { describe, expect, it } from 'vitest';

describe('@cocokits/machines/table import safety', () => {
  it('imports in node without window or document', async () => {
    expect(typeof document).toBe('undefined');
    expect(typeof window).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'changeTableQuery',
      'clampTablePageIndex',
      'defaultTableLabels',
      'defaultTableQuery',
      'filterTableRows',
      'getTableDetailRowProps',
      'getTableExpandTriggerProps',
      'getTableHeaderCellProps',
      'getTablePartProps',
      'getTableRowHeaderCellProps',
      'getTableRowProps',
      'getTableSortIndicatorProps',
      'getTableSortTriggerProps',
      'isEmptyTableFilterValue',
      'isSameTableQuery',
      'isTableFilterChange',
      'isTableQueryReset',
      'nextTableSort',
      'pageTableRows',
      'queryTableRows',
      'resolveTableRow',
      'setTableColumnFilter',
      'sortRows',
      'tableAnatomy',
      'tableDetailRowId',
      'tableMatchers',
      'tableMessages',
      'tableMeta',
      'toTableCsv',
      'toggleTableExpandedKey',
      'transitionTable',
    ]);
  });
});
