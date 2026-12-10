'use client';

import { useMemo, type ReactElement } from 'react';
import { getTableHeaderCellProps, tableAnatomy } from '@cocokits/machines/table';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { TableHeaderCellContext, useTableContext } from './table-context';
import type { TableHeaderCellProps, TablePart } from './table.types';

/** The attributes that state the sort; a consumer value can never replace them. */
const RESERVED = ['aria-sort', 'data-sort-direction'];

function TableHeaderCellImpl({ column, scope, children, ...rest }: TableHeaderCellProps): ReactElement {
  const { state } = useTableContext('Table.HeaderCell');
  const themeAttrs = useThemeAttrs(tableAnatomy).headerCell;
  const context = useMemo(() => ({ column }), [column]);
  const ours = { ...themeAttrs, ...toReactProps(getTableHeaderCellProps(state, column, scope)) };
  const props = mergeProps(ours, { ...withoutReserved(rest, RESERVED), children });
  return (
    <TableHeaderCellContext.Provider value={context}>
      <th {...props} />
    </TableHeaderCellContext.Provider>
  );
}

/**
 * A header cell. It renders a `<th scope="col">`, or the `scope` you set.
 *
 * With a `column`, its `aria-sort` and `data-sort-direction` show the sort while the column is the sorted one. Native
 * `th` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.HeaderCell column="total">
 *   <Table.SortTrigger>Total</Table.SortTrigger>
 * </Table.HeaderCell>
 * @cckPart headerCell
 * @param props - The HeaderCell props.
 * @returns The rendered element inside the provider.
 */
export const TableHeaderCell: TablePart<TableHeaderCellProps> = Object.assign(TableHeaderCellImpl, {
  displayName: 'Table.HeaderCell',
});
