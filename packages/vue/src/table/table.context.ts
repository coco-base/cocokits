import { inject, type ComputedRef, type InjectionKey } from 'vue';
import type { TableEvent, TableRowInput, TableState } from '@cocokits/machines/table';

/** What the TableRoot gives its parts. */
export interface TableContextValue {
  /** The machine state; each part computes its own props from it. */
  readonly state: ComputedRef<TableState>;
  /** Sends a machine event of a trigger. */
  readonly send: (event: TableEvent) => void;
}

/** What a TableHeaderCell gives its sort trigger. */
export interface TableHeaderCellContextValue {
  /** The `column` of the cell, `undefined` when it has none. */
  readonly column: ComputedRef<string | undefined>;
}

/** What a TableRow gives its expand trigger. */
export interface TableRowContextValue {
  /** What the author set on the row. */
  readonly row: ComputedRef<TableRowInput>;
}

/** Injection key of the table context. Not exported from any entry point. */
export const TABLE_KEY: InjectionKey<TableContextValue> = Symbol('cck-table');
/** Injection key of the header cell context. Not exported from any entry point. */
export const TABLE_HEADER_CELL_KEY: InjectionKey<TableHeaderCellContextValue> = Symbol('cck-table-header-cell');
/** Injection key of the row context. Not exported from any entry point. */
export const TABLE_ROW_KEY: InjectionKey<TableRowContextValue> = Symbol('cck-table-row');

/**
 * The context of the nearest TableRoot.
 *
 * @param part - The name of the calling part, for the error.
 * @returns The context.
 * @throws When the part is used outside a TableRoot.
 */
export function useTableContext(part: string): TableContextValue {
  const context = inject(TABLE_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <TableRoot>.`);
  return context;
}
