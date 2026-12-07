'use client';

import type { ReactElement } from 'react';
import { Table as BaseTable, type TableRowProps as BaseTableRowProps } from '@cocokits/react/table';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type TableOptions = CocokitsThemeConfig['components']['table'];

/** The `color` values of the cocokits theme. */
export type TableRowColor = NonNullable<TableOptions['color']['values'][number]>;

/** Props of the themed {@link Table.Row}: the base props plus the cocokits `color`. */
export interface TableRowProps extends Omit<BaseTableRowProps, 'color'> {
  /**
   * Status tint of a row. Show the status as text in a cell too: color is never the only sign.
   */
  readonly color?: TableRowColor | null | undefined;
}

/** The themed {@link Table.Row} component and its `displayName`. */
export interface TableRowComponent {
  (props: TableRowProps): ReactElement;
  displayName: string;
}

function ThemedTableRow({ color, ...props }: TableRowProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="table" options={{ color }}>
      <BaseTable.Row {...props} />
    </ThemeOptionsProvider>
  );
}

/**
 * The cocokits Table row. It renders the base row and supplies `color` to it, which renders `data-color` on the
 * row. The tone of `rowConfig` wins over this prop, then come the `ThemeProvider` override and the config default (no
 * color); `null` removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Table.Row value="a" color="danger"><Table.Cell>Offline</Table.Cell></Table.Row>
 * @cckPart row
 */
export const TableRow: TableRowComponent = Object.assign(ThemedTableRow, { displayName: 'Table.Row' });
