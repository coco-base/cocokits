'use client';

import { BREADCRUMB_LABELS } from '@cocokits/machines/breadcrumb';
import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { BreadcrumbConfig } from './breadcrumb-config.types';

/** The built-in config of the Breadcrumb. */
const BREADCRUMB_DEFAULTS = { labels: BREADCRUMB_LABELS } satisfies BreadcrumbConfig;

const { ConfigProvider, useConfig } = createComponentConfig('breadcrumb', BREADCRUMB_DEFAULTS);

/**
 * Gives the `BreadcrumbConfig` keys, as props, to every Breadcrumb inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above, and `labels` merge one text at a time. The props of the Root win over it, and it wins over the app-wide `breadcrumb` key of `ConfigProvider`.
 *
 * @example
 * <BreadcrumbConfigProvider labels={{ root: 'Brotkrumen' }}>
 *   <Breadcrumb.Root>...</Breadcrumb.Root>
 * </BreadcrumbConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const BreadcrumbConfigProvider: ComponentConfigProvider<BreadcrumbConfig> = ConfigProvider;

/** Reads the config of the Breadcrumb being rendered. @internal */
export const useBreadcrumbConfig: ComponentConfigTools<BreadcrumbConfig, 'labels'>['useConfig'] = useConfig;
