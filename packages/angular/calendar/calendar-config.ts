import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { injectComponentConfig, provideComponentConfig } from '@cocokits/angular-core';
import type { CalendarConfig } from '@cocokits/machines/calendar';

/**
 * The configuration of every Calendar and Range calendar below the provider. Give it with `provideCckCalendarConfig()`,
 * `CCK_CALENDAR_CONFIG` or the `calendar` key of `provideCckConfig()`. An input on the calendar wins over it, then the
 * nearest provider, then the app-wide key, then the built-in default.
 *
 * @remarks `labels` merges one text at a time. Every other key, `dayConfig` included, is replaced as a whole by the level that wins.
 */
export type CckCalendarConfig = CalendarConfig;

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every Calendar and Range calendar, app-wide. */
    calendar?: CckCalendarConfig | undefined;
  }
}

/** The built-in defaults of the Calendar config. */
export const CALENDAR_DEFAULTS: CckCalendarConfig = { weekdayFormat: 'narrow', fixedWeeks: false };

/**
 * The configuration of every calendar below the provider. A raw `useValue` is the whole config of this level; use `provideCckCalendarConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_CALENDAR_CONFIG, useValue: { firstDayOfWeek: 1 } }]
 */
export const CCK_CALENDAR_CONFIG: InjectionToken<CckCalendarConfig | Signal<CckCalendarConfig>> = new InjectionToken<
  CckCalendarConfig | Signal<CckCalendarConfig>
>('CCK_CALENDAR_CONFIG');

/**
 * Gives the configuration to every calendar below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckCalendarConfig({ firstDayOfWeek: 1, labels: { nextMonth: 'Later' } })]
 */
export function provideCckCalendarConfig(config: CckCalendarConfig | Signal<CckCalendarConfig>): Provider {
  return provideComponentConfig(CCK_CALENDAR_CONFIG, config);
}

/**
 * Reads the Calendar config by the precedence rule: the instance values, the providers, the app-wide key, the
 * defaults. Call it in an injection context. A block built on the Calendar reads the same config with it.
 *
 * @param instanceValues - The values set on the instance, read when the config is read.
 * @returns The merged config, as a signal.
 * @internal
 */
export function injectCalendarConfig(instanceValues?: () => Partial<CckCalendarConfig>): Signal<CckCalendarConfig> {
  return injectComponentConfig('calendar', CCK_CALENDAR_CONFIG, CALENDAR_DEFAULTS, instanceValues);
}
