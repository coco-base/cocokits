'use client';

import { useMemo, type ReactElement } from 'react';
import { getTableRowProps, resolveTableRow, tableAnatomy } from '@cocokits/machines/table';
import { toReactProps, useItemThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { TableRowContext, useTableContext } from './table-context';
import type { TablePart, TableRowProps } from './table.types';

/** The attributes that state the row; a consumer value can never replace them. */
const RESERVED = ['data-selected', 'data-expanded', 'data-disabled', 'data-parity'];

function TableRowImpl({ value, selected, disabled, index, children, ...rest }: TableRowProps): ReactElement {
  const { state } = useTableContext('Table.Row');
  const itemThemeAttrs = useItemThemeAttrs(tableAnatomy);
  const input = useMemo(() => ({ value, selected, disabled, index }), [value, selected, disabled, index]);
  const { tone } = resolveTableRow(state, input);
  const ours = { ...itemThemeAttrs('row', { color: tone }), ...toReactProps(getTableRowProps(state, input)) };
  const props = mergeProps(ours, { ...withoutReserved(rest, RESERVED), children });
  const context = useMemo(() => ({ row: input }), [input]);
  return (
    <TableRowContext.Provider value={context}>
      <tr {...props} />
    </TableRowContext.Provider>
  );
}

/**
 * A row of the body. It renders a `<tr>`. Its `data-selected`, `data-expanded` and `data-disabled` show its facts.
 *
 * `index` sets `data-parity`. `aria-description` shows the description of `rowConfig`, unless you set your own. Native `tr` props
 * pass through, and `ref` reaches the element.
 *
 * The `value` is the key of the row in the expanded values, and it is given to `rowConfig`. The row has no
 * `aria-selected`: your app keeps the selection, for example with a checkbox in each row.
 *
 * @example
 * <Table.Row value="order-1042" selected>
 *   <Table.RowHeaderCell>Order 1042</Table.RowHeaderCell>
 *   <Table.Cell>$20</Table.Cell>
 * </Table.Row>
 * @cckPart row
 * @param props - The Row props.
 * @returns The rendered element inside the provider.
 */
export const TableRow: TablePart<TableRowProps> = Object.assign(TableRowImpl, { displayName: 'Table.Row' });
