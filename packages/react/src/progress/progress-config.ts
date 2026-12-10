'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { ProgressConfig } from './progress-config.types';

/** The built-in config of a Progress: no format, so the value text is a whole percent. */
const PROGRESS_DEFAULTS = {} satisfies ProgressConfig;

const { ConfigProvider, useConfig } = createComponentConfig('progress', PROGRESS_DEFAULTS);

/**
 * Gives the `ProgressConfig` keys, as props, to every Progress inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the Progress win over it, and it wins over the app-wide `progress` key of `ConfigProvider`.
 *
 * @example
 * <ProgressConfigProvider format={{ style: 'percent', maximumFractionDigits: 1 }}>
 *   <Progress.Root value={42} aria-label="Upload" />
 * </ProgressConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const ProgressConfigProvider: ComponentConfigProvider<ProgressConfig> = ConfigProvider;

/** Reads the config of the Progress being rendered. @internal */
export const useProgressConfig: ComponentConfigTools<ProgressConfig, never>['useConfig'] = useConfig;
