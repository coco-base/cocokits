'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { TooltipConfig } from './tooltip-config.types';

/** The built-in config of a tooltip. */
const TOOLTIP_DEFAULTS = {
  delayDuration: 700,
  skipDelayDuration: 300,
  disableHoverableContent: false,
  side: 'top',
  align: 'center',
} satisfies TooltipConfig;

/**
 * The per-component level of the Tooltip is `Tooltip.Provider` (it takes the three keys it has as props), so the
 * provider of the config is not exported: `Tooltip.Provider` renders it. `side` and `align` have no provider level.
 */
const { ConfigProvider, useConfig } = createComponentConfig('tooltip', TOOLTIP_DEFAULTS);

/** The config levels `Tooltip.Provider` gives to the tooltips inside it. @internal */
export const TooltipProviderLevel: ComponentConfigProvider<TooltipConfig> = ConfigProvider;

/** Reads the config of the tooltip part being rendered. @internal */
export const useTooltipConfig: ComponentConfigTools<
  TooltipConfig,
  'delayDuration' | 'skipDelayDuration' | 'disableHoverableContent' | 'side' | 'align'
>['useConfig'] = useConfig;
