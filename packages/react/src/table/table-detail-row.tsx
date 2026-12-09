'use client';

import type { ReactElement } from 'react';
import { getTableDetailRowProps, tableAnatomy } from '@cocokits/machines/table';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { useTableContext } from './table-context';
import type { TableDetailRowProps, TablePart } from './table.types';

/** The attributes that tie the row to its trigger; a consumer value can never replace them. */
const RESERVED = ['id', 'hidden'];

function TableDetailRowImpl({ value, children, ...rest }: TableDetailRowProps): ReactElement {
  const { state } = useTableContext('Table.DetailRow');
  const themeAttrs = useThemeAttrs(tableAnatomy).detailRow;
  const ours = { ...themeAttrs, ...toReactProps(getTableDetailRowProps(state, value)) };
  return <tr {...mergeProps(ours, { ...withoutReserved(rest, RESERVED), children })} />;
}

/**
 * The extra row of a row, shown while its `value` is expanded. It renders a `<tr>` with the id the expand trigger
 * points to.
 *
 * It has the native `hidden` attribute while collapsed, and its content stays rendered. Native `tr` props pass
 * through, and `ref` reaches the element.
 *
 * @example
 * <Table.DetailRow value="order-1042">
 *   <Table.DetailCell colSpan={3}>Shipped on Monday.</Table.DetailCell>
 * </Table.DetailRow>
 * @cckPart detailRow
 * @param props - The DetailRow props.
 * @returns The rendered element.
 */
export const TableDetailRow: TablePart<TableDetailRowProps> = Object.assign(TableDetailRowImpl, {
  displayName: 'Table.DetailRow',
});
