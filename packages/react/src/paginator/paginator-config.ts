'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { PaginatorConfig } from './paginator-config.types';

/** The built-in config of a Paginator; `pageSize` has no default here (it falls back to the first option, else 50). */
const PAGINATOR_DEFAULTS = { pageSizeOptions: [], siblingCount: 2, showEdges: false } satisfies PaginatorConfig;

const { ConfigProvider, useConfig } = createComponentConfig('paginator', PAGINATOR_DEFAULTS);

/**
 * Gives the `PaginatorConfig` keys, as props, to every Paginator inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the Paginator win over it, and it wins over the app-wide `paginator` key of `ConfigProvider`. `labels` merges one text at a time.
 *
 * @example
 * <PaginatorConfigProvider pageSizeOptions={[10, 25, 50]} showEdges>
 *   <Paginator.Root length={237}>...</Paginator.Root>
 * </PaginatorConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const PaginatorConfigProvider: ComponentConfigProvider<PaginatorConfig> = ConfigProvider;

/** Reads the config of the Paginator being rendered. @internal */
export const usePaginatorConfig: ComponentConfigTools<
  PaginatorConfig,
  'pageSizeOptions' | 'siblingCount' | 'showEdges'
>['useConfig'] = useConfig;
