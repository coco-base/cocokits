'use client';

import type { ReactElement } from 'react';
import { Table as BaseTable, type TableRootProps as BaseTableRootProps } from '@cocokits/react/table';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type TableOptions = CocokitsThemeConfig['components']['table'];

/** The `size` values of the cocokits theme. */
export type TableSize = TableOptions['size']['values'][number];
/** The `gridLines` values of the cocokits theme. */
export type TableGridLines = TableOptions['gridLines']['values'][number];

/** The eight cocokits options of the themed {@link Table.Root}. */
interface TableThemeProps {
  /**
   * Minimum row height and cell padding; the text stays the same.
   */
  readonly size?: TableSize | null | undefined;
  /**
   * Dividers: between rows, between rows and columns, or none.
   */
  readonly gridLines?: TableGridLines | null | undefined;
  /**
   * Highlights the body row under the pointer.
   */
  readonly hoverEffect?: boolean | null | undefined;
  /**
   * Gives every second body row a tint. The rows need an `index` for it.
   */
  readonly striped?: boolean | null | undefined;
  /**
   * Keeps the header cells at the top of the scroll box. Needs a container with a fixed height that scrolls.
   */
  readonly stickyHeader?: boolean | null | undefined;
  /**
   * Keeps the footer cells at the bottom of the scroll box. Needs a container with a fixed height that scrolls.
   */
  readonly stickyFooter?: boolean | null | undefined;
  /**
   * Keeps the first cell of every row at the start of the scroll box. Needs a container that scrolls sideways.
   */
  readonly stickyFirstColumn?: boolean | null | undefined;
  /**
   * Keeps the last cell of every row at the end of the scroll box. Needs a container that scrolls sideways.
   */
  readonly stickyLastColumn?: boolean | null | undefined;
}

/** Props of the themed {@link Table.Root}: the base props plus the eight cocokits options. */
export type TableRootProps = Omit<BaseTableRootProps, keyof TableThemeProps> & TableThemeProps;

/** The themed {@link Table.Root} component and its `displayName`. */
export interface TableRootComponent {
  (props: TableRootProps): ReactElement;
  displayName: string;
}

function ThemedTableRoot({
  size,
  gridLines,
  hoverEffect,
  striped,
  stickyHeader,
  stickyFooter,
  stickyFirstColumn,
  stickyLastColumn,
  ...props
}: TableRootProps): ReactElement {
  return (
    <ThemeOptionsProvider
      componentName="table"
      options={{
        size,
        gridLines,
        hoverEffect,
        striped,
        stickyHeader,
        stickyFooter,
        stickyFirstColumn,
        stickyLastColumn,
      }}
    >
      <BaseTable.Root {...props} />
    </ThemeOptionsProvider>
  );
}

/**
 * The cocokits Table root. It renders the base Table root and supplies `size`, `gridLines`, `hoverEffect`,
 * `striped`, `stickyHeader`, `stickyFooter`, `stickyFirstColumn` and `stickyLastColumn` to it, which renders the `data-*`
 * attributes on the root. Each option resolves in order: the prop, then the `ThemeProvider` override, then the config
 * default; `null` removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Table.Root aria-label="Orders" size="sm" gridLines="full" hoverEffect striped>
 *   <Table.Body>
 *     <Table.Row><Table.Cell>$20</Table.Cell></Table.Row>
 *   </Table.Body>
 * </Table.Root>
 * @cckPart root
 */
export const TableRoot: TableRootComponent = Object.assign(ThemedTableRoot, { displayName: 'Table.Root' });
