import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { TooltipAlign, TooltipSide } from '@cocokits/machines/tooltip';

/**
 * The configuration of every Tooltip below the provider. Give it with `provideCckTooltipConfig()`,
 * `CCK_TOOLTIP_CONFIG` or the `tooltip` key of `provideCckConfig()`. An input on a tooltip wins over it, then the
 * nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckTooltipConfig {
  /**
   * How long a tooltip waits to show after a mouse or pen hover, in milliseconds.
   * @defaultValue 0
   */
  readonly showDelay?: number | undefined;
  /**
   * How long a tooltip waits to hide after the pointer leaves, in milliseconds. While the pointer can move onto the content, it waits at least 100.
   * @defaultValue 0
   */
  readonly hideDelay?: number | undefined;
  /**
   * Whether the tooltip hides at once when the pointer leaves the trigger. The pointer then cannot move onto the content.
   * @remarks This fails WCAG 1.4.13. Use it only when the content holds nothing that a pointer user must reach.
   * @defaultValue false
   */
  readonly disableTooltipInteractivity?: boolean | undefined;
  /**
   * Whether a tooltip that the pointer opens shows at the point where the pointer entered the trigger. `cckTooltipPositionAtOrigin` on a tooltip wins over it.
   * @defaultValue false
   */
  readonly positionAtOrigin?: boolean | undefined;
  /** The side where a tooltip with only a text prefers to open. @defaultValue 'top' */
  readonly side?: TooltipSide | undefined;
  /** How a tooltip with only a text lines up with the edge of the trigger. @defaultValue 'center' */
  readonly align?: TooltipAlign | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Tooltip, app-wide. */
    tooltip?: CckTooltipConfig | undefined;
  }
}

/**
 * The configuration of every Tooltip below the provider. A raw `useValue` is the whole config of this level; use `provideCckTooltipConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_TOOLTIP_CONFIG, useValue: { showDelay: 300 } }]
 */
export const CCK_TOOLTIP_CONFIG: InjectionToken<CckTooltipConfig | Signal<CckTooltipConfig>> = new InjectionToken<
  CckTooltipConfig | Signal<CckTooltipConfig>
>('CCK_TOOLTIP_CONFIG');

/**
 * Gives the configuration to every Tooltip below it. It merges key by key over the config of a provider above.
 * Give one key and the others keep their built-in defaults.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckTooltipConfig({ showDelay: 300 })]
 */
export function provideCckTooltipConfig(config: CckTooltipConfig | Signal<CckTooltipConfig>): Provider {
  return provideComponentConfig(CCK_TOOLTIP_CONFIG, config);
}

/** The built-in config of a Tooltip, the lowest level. @internal */
export const TOOLTIP_DEFAULTS: Required<CckTooltipConfig> = {
  showDelay: 0,
  hideDelay: 0,
  disableTooltipInteractivity: false,
  positionAtOrigin: false,
  side: 'top',
  align: 'center',
};
