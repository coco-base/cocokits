'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import { DEFAULT_SLIDER_LABELS } from '@cocokits/machines/slider';
import type { SliderConfig } from './slider-config.types';

/** The built-in config of the Slider. */
const SLIDER_DEFAULTS = { labels: DEFAULT_SLIDER_LABELS } satisfies SliderConfig;

const { ConfigProvider, useConfig } = createComponentConfig('slider', SLIDER_DEFAULTS);

/**
 * Gives the `SliderConfig` keys, as props, to every Slider inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The `labels` merge one text at a
 * time. The props of the Slider win over it, and it wins over the app-wide `slider` key of `ConfigProvider`.
 *
 * @example
 * <SliderConfigProvider labels={{ minimum: 'From', maximum: 'To' }}>
 *   <Slider.Root defaultValue={[20, 80]}>...</Slider.Root>
 * </SliderConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const SliderConfigProvider: ComponentConfigProvider<SliderConfig> = ConfigProvider;

/** Reads the config of the Slider being rendered. @internal */
export const useSliderConfig: ComponentConfigTools<SliderConfig, 'labels'>['useConfig'] = useConfig;
