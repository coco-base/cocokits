import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';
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
