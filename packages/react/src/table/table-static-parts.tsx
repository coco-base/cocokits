'use client';

import { createElement, type ReactElement } from 'react';
import {
  getTablePartProps,
  getTableRowHeaderCellProps,
  tableAnatomy,
  type TableStaticPart,
} from '@cocokits/machines/table';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import type { TablePart } from './table.types';
import type {
  TableCaptionProps,
  TableHeaderProps,
  TableHeaderRowProps,
  TableBodyProps,
  TableRowHeaderCellProps,
  TableCellProps,
  TableDetailCellProps,
  TableEmptyRowProps,
  TableEmptyCellProps,
  TableFooterProps,
  TableFooterRowProps,
  TableFooterCellProps,
} from './table-static.types';

/** A part of the table that renders one native element with its class and the theme attributes, nothing else. */
function staticPart<P extends object>(
  displayName: string,
  part: TableStaticPart | 'rowHeaderCell',
  tag: string,
): TablePart<P> {
  function StaticPart(props: P): ReactElement {
    const themeAttrs = useThemeAttrs(tableAnatomy)[part];
    const own = part === 'rowHeaderCell' ? getTableRowHeaderCellProps() : getTablePartProps(part);
    return createElement(
      tag,
      mergeProps({ ...themeAttrs, ...toReactProps(own) }, props as Readonly<Record<string, unknown>>),
    );
  }
  return Object.assign(StaticPart, { displayName });
}

/**
 * The name of the table, as text. It renders a `<caption>`.
 *
 * Native `caption` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.Caption>...</Table.Caption>
 * @cckPart caption
 * @param props - The Caption props.
 * @returns The rendered element.
 */
export const TableCaption: TablePart<TableCaptionProps> = staticPart('Table.Caption', 'caption', 'caption');

/**
 * The header rows: one or more `Table.HeaderRow`. It renders a `<thead>`.
 *
 * Native `thead` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.Header>...</Table.Header>
 * @cckPart header
 * @param props - The Header props.
 * @returns The rendered element.
 */
export const TableHeader: TablePart<TableHeaderProps> = staticPart('Table.Header', 'header', 'thead');

/**
 * The header cells of the row: `Table.HeaderCell`. It renders a `<tr>`.
 *
 * Native `tr` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.HeaderRow>...</Table.HeaderRow>
 * @cckPart headerRow
 * @param props - The HeaderRow props.
 * @returns The rendered element.
 */
export const TableHeaderRow: TablePart<TableHeaderRowProps> = staticPart('Table.HeaderRow', 'headerRow', 'tr');

/**
 * The rows of the body: `Table.Row`, `Table.DetailRow` and `Table.EmptyRow`. It renders a `<tbody>`.
 *
 * Native `tbody` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.Body>...</Table.Body>
 * @cckPart body
 * @param props - The Body props.
 * @returns The rendered element.
 */
export const TableBody: TablePart<TableBodyProps> = staticPart('Table.Body', 'body', 'tbody');

/**
 * The content that names its row. It renders a `<th scope="row">`.
 *
 * Native `th` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.RowHeaderCell>...</Table.RowHeaderCell>
 * @cckPart rowHeaderCell
 * @param props - The RowHeaderCell props.
 * @returns The rendered element.
 */
export const TableRowHeaderCell: TablePart<TableRowHeaderCellProps> = staticPart(
  'Table.RowHeaderCell',
  'rowHeaderCell',
  'th',
);

/**
 * The content of the cell. It renders a `<td>`.
 *
 * Native `td` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.Cell>...</Table.Cell>
 * @cckPart cell
 * @param props - The Cell props.
 * @returns The rendered element.
 */
export const TableCell: TablePart<TableCellProps> = staticPart('Table.Cell', 'cell', 'td');

/**
 * The detail content. Set `colSpan` to the number of columns. It renders a `<td>`.
 *
 * Native `td` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.DetailCell>...</Table.DetailCell>
 * @cckPart detailCell
 * @param props - The DetailCell props.
 * @returns The rendered element.
 */
export const TableDetailCell: TablePart<TableDetailCellProps> = staticPart('Table.DetailCell', 'detailCell', 'td');

/**
 * The empty cell. Render the row yourself when there are no rows. It renders a `<tr>`.
 *
 * Native `tr` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.EmptyRow>...</Table.EmptyRow>
 * @cckPart emptyRow
 * @param props - The EmptyRow props.
 * @returns The rendered element.
 */
export const TableEmptyRow: TablePart<TableEmptyRowProps> = staticPart('Table.EmptyRow', 'emptyRow', 'tr');

/**
 * The message, for example text and a button. Set `colSpan` to the number of columns. It renders a `<td>`.
 *
 * Native `td` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.EmptyCell>...</Table.EmptyCell>
 * @cckPart emptyCell
 * @param props - The EmptyCell props.
 * @returns The rendered element.
 */
export const TableEmptyCell: TablePart<TableEmptyCellProps> = staticPart('Table.EmptyCell', 'emptyCell', 'td');

/**
 * The footer rows: one or more `Table.FooterRow`. It renders a `<tfoot>`.
 *
 * Native `tfoot` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.Footer>...</Table.Footer>
 * @cckPart footer
 * @param props - The Footer props.
 * @returns The rendered element.
 */
export const TableFooter: TablePart<TableFooterProps> = staticPart('Table.Footer', 'footer', 'tfoot');

/**
 * The footer cells of the row: `Table.FooterCell`. It renders a `<tr>`.
 *
 * Native `tr` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.FooterRow>...</Table.FooterRow>
 * @cckPart footerRow
 * @param props - The FooterRow props.
 * @returns The rendered element.
 */
export const TableFooterRow: TablePart<TableFooterRowProps> = staticPart('Table.FooterRow', 'footerRow', 'tr');

/**
 * The content of the cell. Set `colSpan` to the number of columns it spans. It renders a `<td>`.
 *
 * Native `td` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Table.FooterCell>...</Table.FooterCell>
 * @cckPart footerCell
 * @param props - The FooterCell props.
 * @returns The rendered element.
 */
export const TableFooterCell: TablePart<TableFooterCellProps> = staticPart('Table.FooterCell', 'footerCell', 'td');
