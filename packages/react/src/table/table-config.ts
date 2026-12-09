'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { TableConfig } from './table-config.types';

/** The built-in config of the Table. */
const TABLE_DEFAULTS = { sortStart: 'ascending', sortDisableClear: false } satisfies TableConfig;

const { ConfigProvider, useConfig } = createComponentConfig('table', TABLE_DEFAULTS);

/**
 * Gives the `TableConfig` keys, as props, to every Table inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the Table win over it, and it wins over the app-wide `table` key of `ConfigProvider`.
 *
 * @example
 * <TableConfigProvider sortDisableClear labels={{ expandTrigger: 'Show details' }}>
 *   <Table.Root>...</Table.Root>
 * </TableConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const TableConfigProvider: ComponentConfigProvider<TableConfig> = ConfigProvider;

/** Reads the config of the Table being rendered. @internal */
export const useTableConfig: ComponentConfigTools<TableConfig, 'sortStart' | 'sortDisableClear'>['useConfig'] =
  useConfig;
