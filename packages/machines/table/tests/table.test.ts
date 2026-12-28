import { describe, expect, it, vi } from 'vitest';
import {
  defaultTableLabels,
  getTableDetailRowProps,
  getTableExpandTriggerProps,
  getTableHeaderCellProps,
  getTablePartProps,
  getTableRowHeaderCellProps,
  getTableRowProps,
  getTableSortIndicatorProps,
  getTableSortTriggerProps,
  nextTableSort,
  resolveTableRow,
  tableAnatomy,
  tableDetailRowId,
  tableMessages,
  toggleTableExpandedKey,
  transitionTable,
  type TableEvent,
  type TableSort,
  type TableSortDirection,
  type TableState,
} from '../index';

const base = (over: Partial<TableState> = {}): TableState => ({ id: 'root', ...over });
const event = new Event('click', { cancelable: true });

describe('tableAnatomy', () => {
  it('has the twenty parts with their classes', () => {
    expect(tableAnatomy.classes).toEqual({
      container: 'cck-table__container',
      root: 'cck-table',
      caption: 'cck-table__caption',
      header: 'cck-table__header',
      headerRow: 'cck-table__header-row',
      headerCell: 'cck-table__header-cell',
      sortTrigger: 'cck-table__sort-trigger',
      sortIndicator: 'cck-table__sort-indicator',
      body: 'cck-table__body',
      row: 'cck-table__row',
      rowHeaderCell: 'cck-table__row-header-cell',
      cell: 'cck-table__cell',
      expandTrigger: 'cck-table__expand-trigger',
      detailRow: 'cck-table__detail-row',
      detailCell: 'cck-table__detail-cell',
      emptyRow: 'cck-table__empty-row',
      emptyCell: 'cck-table__empty-cell',
      footer: 'cck-table__footer',
      footerRow: 'cck-table__footer-row',
      footerCell: 'cck-table__footer-cell',
    });
  });
});

interface SortCase {
  readonly name: string;
  readonly start: TableSortDirection;
  readonly disableClear: boolean;
  readonly current: TableSort | null;
  readonly next: TableSort | null;
}

function sortCases(): SortCase[] {
  const cases: SortCase[] = [];
  for (const start of ['ascending', 'descending'] as const) {
    const opposite = start === 'ascending' ? 'descending' : 'ascending';
    for (const disableClear of [false, true]) {
      const where = `start ${start}, disableClear ${String(disableClear)}`;
      const first = { column: 'a', direction: start } as const;
      const second = { column: 'a', direction: opposite } as const;
      cases.push(
        { name: `${where}: none gives start`, start, disableClear, current: null, next: first },
        {
          name: `${where}: another column gives start`,
          start,
          disableClear,
          current: { column: 'b', direction: opposite },
          next: first,
        },
        { name: `${where}: start gives opposite`, start, disableClear, current: first, next: second },
        {
          name: `${where}: opposite gives ${disableClear ? 'start' : 'null'}`,
          start,
          disableClear,
          current: second,
          next: disableClear ? first : null,
        },
      );
    }
  }
  return cases;
}

describe('nextTableSort', () => {
  it.each(sortCases())('$name', ({ start, disableClear, current, next }) => {
    expect(nextTableSort(current, 'a', { start, disableClear })).toEqual(next);
  });

  it('starts ascending without options', () => {
    expect(nextTableSort(null, 'a')).toEqual({ column: 'a', direction: 'ascending' });
  });
});

describe('toggleTableExpandedKey', () => {
  it('adds a missing value at the end and removes a present one', () => {
    expect(toggleTableExpandedKey(['a', 'b'], 'c')).toEqual(['a', 'b', 'c']);
    expect(toggleTableExpandedKey(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
  });

  it('never changes its input', () => {
    const input = Object.freeze(['a', 'b']);
    const added = toggleTableExpandedKey(input, 'c');
    const removed = toggleTableExpandedKey(input, 'a');
    expect(input).toEqual(['a', 'b']);
    expect(added).not.toBe(input);
    expect(removed).not.toBe(input);
  });
});

describe('toggleTableExpandedKey with a mode', () => {
  it('leaves the opened value alone in single mode', () => {
    expect(toggleTableExpandedKey(['a'], 'b', 'single')).toEqual(['b']);
    expect(toggleTableExpandedKey(['b'], 'b', 'single')).toEqual([]);
    expect(toggleTableExpandedKey(['a', 'b'], 'b', 'single')).toEqual(['a']);
  });

  it('keeps the list behaviour in multiple mode', () => {
    expect(toggleTableExpandedKey(['a'], 'b', 'multiple')).toEqual(['a', 'b']);
  });

  it('reads expandMode from the state in transitionTable', () => {
    const click = { type: 'EXPAND.CLICK', value: 'b', event } as const;
    expect(transitionTable(base({ expandedKeys: ['a'], expandMode: 'single' }), click)).toEqual({
      expandedKeys: ['b'],
    });
    expect(transitionTable(base({ expandedKeys: ['a'] }), click)).toEqual({ expandedKeys: ['a', 'b'] });
  });
});

describe('row parity', () => {
  it.each([
    { index: 0, parity: 'even' },
    { index: 1, parity: 'odd' },
    { index: 2, parity: 'even' },
    { index: undefined, parity: undefined },
  ])('index $index gives data-parity $parity and no index prop', ({ index, parity }) => {
    const props = getTableRowProps(base(), { index });
    expect(props['data-parity']).toBe(parity);
    expect(Object.keys(props)).not.toContain('index');
  });
});

describe('transitionTable', () => {
  const click: TableEvent = { type: 'SORT.CLICK', column: 'a', event };

  it('reports the next sort of a sort click, with the config of the state', () => {
    expect(transitionTable(base(), click)).toEqual({ sort: { column: 'a', direction: 'ascending' } });
    expect(transitionTable(base({ sortStart: 'descending' }), click)).toEqual({
      sort: { column: 'a', direction: 'descending' },
    });
  });

  it('reports a cleared sort as null, and the start direction again with sortDisableClear', () => {
    const opposite = { column: 'a', direction: 'descending' } as const;
    expect(transitionTable(base({ sort: opposite }), click)).toStrictEqual({ sort: null });
    expect(transitionTable(base({ sort: opposite, sortDisableClear: true }), click)).toEqual({
      sort: { column: 'a', direction: 'ascending' },
    });
  });

  it('reports the toggled expanded values of an expand click', () => {
    const expand: TableEvent = { type: 'EXPAND.CLICK', value: 'r2', event };
    expect(transitionTable(base({ expandedKeys: ['r1'] }), expand)).toEqual({ expandedKeys: ['r1', 'r2'] });
    expect(transitionTable(base({ expandedKeys: ['r1', 'r2'] }), expand)).toEqual({ expandedKeys: ['r1'] });
    expect(transitionTable(base(), expand)).toEqual({ expandedKeys: ['r2'] });
  });
});

describe('resolveTableRow and getTableRowProps', () => {
  const cases = [
    { own: true, config: undefined, disabled: true },
    { own: true, config: false, disabled: true },
    { own: false, config: true, disabled: false },
    { own: false, config: undefined, disabled: false },
    { own: undefined, config: true, disabled: true },
    { own: undefined, config: false, disabled: false },
  ];
  it.each(cases)('own $own, rowConfig $config gives disabled $disabled', ({ own, config, disabled }) => {
    const rowConfig = config === undefined ? undefined : () => ({ disabled: config });
    const state = base({ rowConfig });
    expect(getTableRowProps(state, { value: 'r', disabled: own })['data-disabled']).toBe(disabled ? '' : undefined);
    expect(resolveTableRow(state, { value: 'r', disabled: own }).disabled).toBe(disabled);
  });

  it('gives rowConfig the value, selected and expanded facts', () => {
    const rowConfig = vi.fn(() => ({}));
    getTableRowProps(base({ rowConfig, expandedKeys: ['r'] }), { value: 'r', selected: true });
    getTableRowProps(base({ rowConfig }), {});
    expect(rowConfig).toHaveBeenNthCalledWith(1, { value: 'r', selected: true, expanded: true });
    expect(rowConfig).toHaveBeenNthCalledWith(2, { value: undefined, selected: false, expanded: false });
  });

  it('renders the facts and the description, and hands the tone on', () => {
    const state = base({ expandedKeys: ['r'], rowConfig: () => ({ description: 'Overdue', tone: 'danger' }) });
    expect(getTableRowProps(state, { value: 'r', selected: true })).toEqual({
      class: 'cck-table__row',
      'data-selected': '',
      'data-expanded': '',
      'data-disabled': undefined,
      'aria-description': 'Overdue',
    });
    expect(resolveTableRow(state, { value: 'r' }).tone).toBe('danger');
  });

  it('renders no fact for a plain row, and never aria-selected or aria-expanded', () => {
    const props = getTableRowProps(base(), {});
    expect(props).toEqual({
      class: 'cck-table__row',
      'data-selected': undefined,
      'data-expanded': undefined,
      'data-disabled': undefined,
      'aria-description': undefined,
    });
    expect(Object.keys(props)).not.toContain('aria-selected');
    expect(Object.keys(props)).not.toContain('aria-expanded');
  });
});

describe('header cell, sort trigger and sort indicator', () => {
  const sorted = base({ sort: { column: 'total', direction: 'descending' } });

  it('renders aria-sort only on the sorted column', () => {
    expect(getTableHeaderCellProps(sorted, 'total')).toEqual({
      class: 'cck-table__header-cell',
      scope: 'col',
      'aria-sort': 'descending',
      'data-sort-direction': 'descending',
    });
    expect(getTableHeaderCellProps(sorted, 'name')['aria-sort']).toBeUndefined();
    expect(getTableHeaderCellProps(sorted, undefined)['aria-sort']).toBeUndefined();
    expect(getTableHeaderCellProps(base(), 'total')['data-sort-direction']).toBeUndefined();
  });

  it('keeps the scope the author gives', () => {
    expect(getTableHeaderCellProps(base(), undefined, 'colgroup').scope).toBe('colgroup');
  });

  it('gives the trigger and the indicator the direction of their column', () => {
    expect(getTableSortTriggerProps(sorted, 'total', false, vi.fn())).toMatchObject({
      class: 'cck-table__sort-trigger',
      type: 'button',
      'data-sort-direction': 'descending',
    });
    expect(getTableSortTriggerProps(sorted, 'name', false, vi.fn())['data-sort-direction']).toBeUndefined();
    expect(getTableSortIndicatorProps(sorted, 'total')).toEqual({
      class: 'cck-table__sort-indicator',
      'aria-hidden': 'true',
      'data-sort-direction': 'descending',
    });
  });

  it('sends a sort click for its column', () => {
    const send = vi.fn();
    getTableSortTriggerProps(base(), 'total', false, send).onClick(event);
    expect(send).toHaveBeenCalledWith({ type: 'SORT.CLICK', column: 'total', event });
  });

  it.each([
    ['a disabled trigger', 'total', true],
    ['a trigger without a column', undefined, false],
  ] as const)('sends nothing for %s', (_name, column, disabled) => {
    const send = vi.fn();
    getTableSortTriggerProps(base(), column, disabled, send).onClick(event);
    expect(send).not.toHaveBeenCalled();
  });

  it('sends nothing for a click that was already handled', () => {
    const send = vi.fn();
    const handled = new Event('click', { cancelable: true });
    handled.preventDefault();
    getTableSortTriggerProps(base(), 'total', false, send).onClick(handled);
    expect(send).not.toHaveBeenCalled();
  });
});

describe('expand trigger and detail row', () => {
  const open = base({ expandedKeys: ['r 1'] });
  const trigger = (state: TableState, row = { value: 'r 1' } as { value?: string; disabled?: boolean }, name = {}) =>
    getTableExpandTriggerProps(state, row, name, vi.fn());

  it('links the trigger to the detail row by id', () => {
    expect(trigger(open)['aria-controls']).toBe(getTableDetailRowProps(open, 'r 1').id);
    expect(getTableDetailRowProps(open, 'r 1').id).toBe(tableDetailRowId('root', 'r 1'));
  });

  it('gives values with spaces or quotes valid, distinct ids', () => {
    const ids = ['a b', 'a"b', "a'b", 'a_b', 'a-b'].map((value) => tableDetailRowId('root', value));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^root-detail-[A-Za-z0-9_-]+$/);
  });

  it('renders the expanded and the collapsed trigger and detail row', () => {
    expect(trigger(open)).toMatchObject({
      class: 'cck-table__expand-trigger',
      type: 'button',
      'aria-expanded': 'true',
      'data-expanded': '',
      'data-disabled': undefined,
      disabled: undefined,
    });
    expect(getTableDetailRowProps(open, 'r 1').hidden).toBeUndefined();
    expect(trigger(base())).toMatchObject({ 'aria-expanded': 'false', 'data-expanded': undefined });
    expect(getTableDetailRowProps(base(), 'r 1')).toMatchObject({ class: 'cck-table__detail-row', hidden: true });
  });

  it('disables the trigger of a disabled row, own or from rowConfig', () => {
    expect(trigger(base(), { value: 'r', disabled: true })).toMatchObject({ disabled: true, 'data-disabled': '' });
    expect(trigger(base({ rowConfig: () => ({ disabled: true }) }), { value: 'r' }).disabled).toBe(true);
  });

  it('disables a trigger that is disabled itself, and its click sends nothing', () => {
    const send = vi.fn();
    const own = getTableExpandTriggerProps(base(), { value: 'r' }, { disabled: true }, send);
    expect(own).toMatchObject({ disabled: true, 'data-disabled': '' });
    own.onClick(event);
    expect(send).not.toHaveBeenCalled();
    // An own `false` does not enable the trigger of a disabled row.
    expect(trigger(base(), { value: 'r', disabled: true }, { disabled: false }).disabled).toBe(true);
  });

  it('names the trigger: default, instance labels, the author label, none for labelledby', () => {
    const name = (state: TableState, own = {}) => trigger(state, { value: 'r' }, own)['aria-label'];
    expect(defaultTableLabels.expandTrigger).toBe('Toggle details');
    expect(name(base())).toBe('Toggle details');
    expect(name(base({ labels: { expandTrigger: 'Show lines' } }))).toBe('Show lines');
    expect(name(base({ labels: { expandTrigger: 'Show lines' } }), { label: 'Open 1042' })).toBe('Open 1042');
    expect(name(base(), { labelledby: 'cell' })).toBeUndefined();
    expect(name(base(), { label: '', labelledby: '' })).toBe('Toggle details');
    expect(name(base(), { label: '', labelledby: 'cell' })).toBeUndefined();
  });

  it('sends an expand click for its value', () => {
    const send = vi.fn();
    getTableExpandTriggerProps(base(), { value: 'r' }, {}, send).onClick(event);
    expect(send).toHaveBeenCalledWith({ type: 'EXPAND.CLICK', value: 'r', event });
  });

  it.each([
    ['a row without a value', {}],
    ['a disabled row', { value: 'r', disabled: true }],
  ])('sends nothing for %s', (_name, row) => {
    const send = vi.fn();
    getTableExpandTriggerProps(base(), row, {}, send).onClick(event);
    expect(send).not.toHaveBeenCalled();
  });
});

describe('static parts and messages', () => {
  it('gives each its class, and the row header cell its scope', () => {
    expect(getTablePartProps('container')).toEqual({ class: 'cck-table__container' });
    expect(getTablePartProps('root')).toEqual({ class: 'cck-table' });
    expect(getTablePartProps('footerCell')).toEqual({ class: 'cck-table__footer-cell' });
    expect(getTableRowHeaderCellProps()).toEqual({ class: 'cck-table__row-header-cell', scope: 'row' });
  });

  it('prefixes every development message with CocoKits', () => {
    for (const message of Object.values(tableMessages)) expect(message).toMatch(/^CocoKits: /);
  });
});
