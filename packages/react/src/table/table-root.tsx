'use client';

import { useEffect, useId, useMemo, useRef, type ReactElement, type RefObject } from 'react';
import {
  getTablePartProps,
  tableAnatomy,
  tableMessages,
  transitionTable,
  type TableEvent,
  type TableState,
} from '@cocokits/machines/table';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { isDevelopment } from '../internal/dev';
import { mergeProps } from '../internal/merge-props';
import { useControllableState } from '../internal/use-controllable-state';
import { useMergedRef } from '../internal/use-merged-ref';
import { useTableConfig } from './table-config';
import { TableContext, type TableContextValue } from './table-context';
import type { TableChangeDetails, TablePart, TableRootProps, TableSort } from './table.types';

const NO_KEYS: readonly string[] = [];

/** Development only: warns once after mount when nothing names the table. */
function useNameCheck(element: RefObject<HTMLTableElement | null>): void {
  const warned = useRef(false);
  useEffect(() => {
    const table = element.current;
    if (!isDevelopment() || warned.current || table === null) return;
    const named =
      Array.from(table.children).some((child) => child.localName === 'caption') ||
      table.hasAttribute('aria-label') ||
      table.hasAttribute('aria-labelledby');
    if (named) return;
    warned.current = true;
    console.warn(tableMessages.tableWithoutName);
  }, [element]);
}

function TableRootImpl({
  sort: sortProp,
  defaultSort,
  onSortChange,
  sortStart: sortStartProp,
  sortDisableClear: sortDisableClearProp,
  expandedKeys: keysProp,
  defaultExpandedKeys,
  onExpandedChange,
  expandMode,
  rowConfig: rowConfigProp,
  labels: labelsProp,
  ref,
  children,
  ...rest
}: TableRootProps): ReactElement {
  const id = useId();
  const themeAttrs = useThemeAttrs(tableAnatomy).root;
  const { sortStart, sortDisableClear, labels, rowConfig } = useTableConfig({
    sortStart: sortStartProp,
    sortDisableClear: sortDisableClearProp,
    labels: labelsProp,
    rowConfig: rowConfigProp,
  });
  const [sort, setSort] = useControllableState<TableSort | null, TableChangeDetails>({
    value: sortProp,
    defaultValue: defaultSort ?? null,
    onChange: onSortChange,
    name: '<Table.Root sort>',
  });
  const [expandedKeys, setExpandedKeys] = useControllableState<readonly string[], TableChangeDetails>({
    value: keysProp,
    defaultValue: defaultExpandedKeys ?? NO_KEYS,
    onChange: onExpandedChange,
    name: '<Table.Root expandedKeys>',
  });

  const state = useMemo<TableState>(
    () => ({ id, sort, expandedKeys, expandMode, sortStart, sortDisableClear, labels, rowConfig }),
    [id, sort, expandedKeys, expandMode, sortStart, sortDisableClear, labels, rowConfig],
  );
  const context = useMemo<TableContextValue>(() => {
    const send = (event: TableEvent): void => {
      const result = transitionTable(state, event);
      const details: TableChangeDetails = { reason: 'user', event: event.event };
      if (result.sort !== undefined) setSort(result.sort, details);
      if (result.expandedKeys !== undefined) setExpandedKeys(result.expandedKeys, details);
    };
    return { state, send };
  }, [state, setSort, setExpandedKeys]);

  const element = useRef<HTMLTableElement | null>(null);
  useNameCheck(element);
  const mergedRef = useMergedRef<HTMLTableElement>(ref, undefined, element);
  const ours = { ...themeAttrs, ...toReactProps(getTablePartProps('root')), ref: mergedRef };
  const props = mergeProps(ours, { ...rest, children });
  return (
    <TableContext.Provider value={context}>
      <table {...props} />
    </TableContext.Provider>
  );
}

/**
 * The table: a native `<table>` that holds the sort and the expanded rows. It gives them to its parts and never
 * sorts, filters or pages your rows. Native `table` props pass through, and `ref` reaches the element.
 *
 * Name the table with a `Table.Caption`, an `aria-label` or an `aria-labelledby`. In development, a table without a
 * name logs a warning.
 *
 * The table never sorts your rows. Give `useTableData` the data and bind its `sort`, or sort with `sortRows`.
 *
 * Control the sort with `sort` and `onSortChange`, and the expanded rows with `expandedKeys` and `onExpandedChange`.
 * Or set `defaultSort` and `defaultExpandedKeys` and let the table keep them.
 *
 * @example
 * <Table.Container>
 *   <Table.Root defaultSort={{ column: 'total', direction: 'descending' }}>
 *     <Table.Caption>Orders. A header with a button sorts the column.</Table.Caption>
 *     <Table.Header>
 *       <Table.HeaderRow>
 *         <Table.HeaderCell column="total"><Table.SortTrigger>Total</Table.SortTrigger></Table.HeaderCell>
 *         <Table.HeaderCell>Details</Table.HeaderCell>
 *       </Table.HeaderRow>
 *     </Table.Header>
 *     <Table.Body>
 *       <Table.Row value="1042">
 *         <Table.RowHeaderCell>1042</Table.RowHeaderCell>
 *         <Table.Cell><Table.ExpandTrigger /></Table.Cell>
 *       </Table.Row>
 *       <Table.DetailRow value="1042"><Table.DetailCell colSpan={2}>Two items.</Table.DetailCell></Table.DetailRow>
 *       <Table.EmptyRow><Table.EmptyCell colSpan={2}>No more orders.</Table.EmptyCell></Table.EmptyRow>
 *     </Table.Body>
 *     <Table.Footer>
 *       <Table.FooterRow><Table.FooterCell colSpan={2}>1 order</Table.FooterCell></Table.FooterRow>
 *     </Table.Footer>
 *   </Table.Root>
 * </Table.Container>
 * @cckPart root
 * @param props - The Root props.
 * @returns The rendered element inside the provider.
 */
export const TableRoot: TablePart<TableRootProps> = Object.assign(TableRootImpl, { displayName: 'Table.Root' });
