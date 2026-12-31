import { createComponentConfig } from '@cocokits/vue-core';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';

/**
 * The defaults of every Tooltip. A `TooltipProvider` sets the first three keys for the tooltips inside it, and a
 * prop of a part wins over it. The app-wide `tooltip` key sits below them.
 */
export interface TooltipConfig {
  /**
   * The milliseconds between a mouse or pen hover and a tooltip showing.
   *
   * @defaultValue 700
   */
  readonly delayDuration?: number | undefined;
  /**
   * The milliseconds after a tooltip of a group closed, during which a hover on another trigger opens at once.
   *
   * @defaultValue 300
   */
  readonly skipDelayDuration?: number | undefined;
  /**
   * Whether the pointer cannot move onto the content without closing the tooltip.
   *
   * @defaultValue false
   */
  readonly disableHoverableContent?: boolean | undefined;
  /**
   * The side of the trigger the content opens on. A `TooltipContent` prop wins over it.
   *
   * @defaultValue 'top'
   */
  readonly side?: OverlaySide | undefined;
  /**
   * How the content lines up along the edge of the trigger. It moves the popup, not its text. A `TooltipContent` prop wins over it.
   *
   * @defaultValue 'center'
   */
  readonly align?: OverlayAlign | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Tooltip. */
    readonly tooltip?: TooltipConfig | undefined;
  }
}

const DEFAULTS: TooltipConfig = {
  delayDuration: 700,
  skipDelayDuration: 300,
  disableHoverableContent: false,
  side: 'top',
  align: 'center',
};

const tooltip = createComponentConfig('tooltip', DEFAULTS);

/**
 * The provider of the `TooltipProvider`: it gives the keys its props set to the tooltips inside it. Not exported
 * from the entry point: the `TooltipProvider` is the per-component provider of the Tooltip.
 *
 * @internal
 */
export const provideTooltipConfig = tooltip.provideConfig;

/**
 * Resolves the config of one Tooltip part: its own values, the providers, the app-wide `tooltip` key, the defaults.
 *
 * @internal
 */
export const useTooltipConfig = tooltip.useConfig;
