import type { TooltipContentProps, TooltipProviderProps, TooltipRootProps } from './tooltip.types';

/**
 * The config of the Tooltip: the defaults that every tooltip below a provider takes for the props it does not set.
 *
 * @remarks
 * Each key means the same as the prop it comes from. `delayDuration` and `disableHoverableContent` come from
 * `Tooltip.Root` and `Tooltip.Provider`. `skipDelayDuration` comes from `Tooltip.Provider`. `side` and `align` come
 * from `Tooltip.Content`.
 */
export interface TooltipConfig
  extends
    Pick<TooltipRootProps, 'delayDuration' | 'disableHoverableContent'>,
    Pick<TooltipProviderProps, 'skipDelayDuration'>,
    Pick<TooltipContentProps, 'side' | 'align'> {}

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every tooltip, as the app-wide `tooltip` key. */
    readonly tooltip?: TooltipConfig | undefined;
  }
}
