'use client';

import { createContext, useContext, type Context } from 'react';
import type { TableEvent, TableRowInput, TableState } from '@cocokits/machines/table';

/** What the Root gives its parts. */
export interface TableContextValue {
  /** The machine state; each part computes its own props from it. */
  readonly state: TableState;
  /** Sends a machine event of a trigger. */
  readonly send: (event: TableEvent) => void;
}

/** What a Header cell gives its sort trigger. */
export interface TableHeaderCellContextValue {
  /** The `column` of the cell, `undefined` when it has none. */
  readonly column: string | undefined;
}

/** What a Row gives its expand trigger. */
export interface TableRowContextValue {
  /** What the author set on the row. */
  readonly row: TableRowInput;
}

/** The context of the Root. */
export const TableContext: Context<TableContextValue | null> = createContext<TableContextValue | null>(null);

/** The context of the Header cell; `null` outside a header cell. */
export const TableHeaderCellContext: Context<TableHeaderCellContextValue | null> =
  createContext<TableHeaderCellContextValue | null>(null);

/** The context of the Row; `null` outside a row. */
export const TableRowContext: Context<TableRowContextValue | null> = createContext<TableRowContextValue | null>(null);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `Table.Row`.
 * @returns The context.
 * @throws When the part is not inside a `Table.Root`.
 */
export function useTableContext(part: string): TableContextValue {
  const context = useContext(TableContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <Table.Root>.`);
  return context;
}
