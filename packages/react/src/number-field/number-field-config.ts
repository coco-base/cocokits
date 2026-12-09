'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import { numberFieldLabels } from '@cocokits/machines/number-field';
import type { NumberFieldConfig } from './number-field-config.types';

/** The built-in config of a Number field: the English stepper names. */
const NUMBER_FIELD_DEFAULTS = { labels: numberFieldLabels } satisfies NumberFieldConfig;

const { ConfigProvider, useConfig } = createComponentConfig('numberField', NUMBER_FIELD_DEFAULTS);

/**
 * Gives the `NumberFieldConfig` keys, as props, to every Number field inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above, and `labels` merge one text at a time. The `labels` prop of the Number field wins over it, and it wins over the app-wide `numberField` key of `ConfigProvider`.
 *
 * @example
 * <NumberFieldConfigProvider labels={{ increment: 'Mehr', decrement: 'Weniger' }}>
 *   <NumberField.Root>...</NumberField.Root>
 * </NumberFieldConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const NumberFieldConfigProvider: ComponentConfigProvider<NumberFieldConfig> = ConfigProvider;

/** Reads the config of the Number field being rendered. @internal */
export const useNumberFieldConfig: ComponentConfigTools<NumberFieldConfig, 'labels'>['useConfig'] = useConfig;
