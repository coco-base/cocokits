import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { injectComponentConfig, provideComponentConfig } from '@cocokits/angular-core';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';

/**
 * The configuration of every popover content below the provider. Give it with `provideCckPopoverConfig()`,
 * `CCK_POPOVER_CONFIG` or the `popover` key of `provideCckConfig()`. An input on the content wins over it, then the
 * nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckPopoverConfig {
  /**
   * The side of the trigger where the content prefers to open.
   * @defaultValue 'bottom'
   */
  readonly side?: OverlaySide | undefined;
  /**
   * How the content lines up with the edge of the trigger. It moves the popup, not its text.
   * @defaultValue 'center'
   */
  readonly align?: OverlayAlign | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every popover content, app-wide. */
    popover?: CckPopoverConfig | undefined;
  }
}

/**
 * The configuration of every popover content below the provider. A raw `useValue` is the whole config of this level; use `provideCckPopoverConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_POPOVER_CONFIG, useValue: { side: 'top', align: 'start' } }]
 */
export const CCK_POPOVER_CONFIG: InjectionToken<CckPopoverConfig | Signal<CckPopoverConfig>> = new InjectionToken<
  CckPopoverConfig | Signal<CckPopoverConfig>
>('CCK_POPOVER_CONFIG');

/**
 * Gives the configuration to every popover content below it. It merges key by key over the config of a provider above.
 * Give one key and the other keeps its built-in default.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckPopoverConfig({ side: 'top' })]
 */
export function provideCckPopoverConfig(config: CckPopoverConfig | Signal<CckPopoverConfig>): Provider {
  return provideComponentConfig(CCK_POPOVER_CONFIG, config);
}

const DEFAULTS: Required<CckPopoverConfig> = { side: 'bottom', align: 'center' };

/**
 * Reads the Popover config by the precedence rule: the instance values, the providers, the app-wide key, the defaults.
 * Call it in an injection context.
 *
 * @param instanceValues - The values set on the instance, read when the config is read.
 * @returns The merged config, as a signal.
 * @internal
 */
export function injectPopoverConfig(
  instanceValues?: () => Partial<CckPopoverConfig>,
): Signal<Required<CckPopoverConfig>> {
  return injectComponentConfig('popover', CCK_POPOVER_CONFIG, DEFAULTS, instanceValues);
}
