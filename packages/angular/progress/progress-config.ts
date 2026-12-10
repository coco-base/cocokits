import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
import type { ProgressConfig } from '@cocokits/machines/progress';

/**
 * The configuration of every Progress below the provider. Give it with `provideCckProgressConfig()`,
 * `CCK_PROGRESS_CONFIG` or the `progress` key of `provideCckConfig()`. An input on a progress wins over it, then the
 * nearest provider, then the app-wide key, then the built-in default.
 */
export type CckProgressConfig = ProgressConfig;

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Progress, app-wide. */
    progress?: CckProgressConfig | undefined;
  }
}

/**
 * The configuration of every Progress below the provider. A raw `useValue` is the whole config of this level; use `provideCckProgressConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_PROGRESS_CONFIG, useValue: { format: { maximumFractionDigits: 1, style: 'percent' } } }]
 */
export const CCK_PROGRESS_CONFIG: InjectionToken<CckProgressConfig | Signal<CckProgressConfig>> = new InjectionToken<
  CckProgressConfig | Signal<CckProgressConfig>
>('CCK_PROGRESS_CONFIG');

/**
 * Gives the configuration to every Progress below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckProgressConfig({ format: { style: 'percent', maximumFractionDigits: 1 } })]
 */
export function provideCckProgressConfig(config: CckProgressConfig | Signal<CckProgressConfig>): Provider {
  return provideComponentConfig(CCK_PROGRESS_CONFIG, config);
}

/** The built-in config of a Progress, the lowest level: no format, so the text is the whole percent. @internal */
export const PROGRESS_DEFAULTS: CckProgressConfig = {};
