import type { CalendarConfig } from '@cocokits/machines/calendar';
import { createComponentConfig } from '@cocokits/vue-core';

export type { CalendarConfig };

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The config of every Calendar and Range calendar, as the app-wide `calendar` key. */
    readonly calendar?: CalendarConfig | undefined;
  }
}

/** The built-in config of the Calendar and the Range calendar. */
const DEFAULTS: CalendarConfig = { weekdayFormat: 'narrow', fixedWeeks: false };

const calendar = createComponentConfig('calendar', DEFAULTS);

/**
 * Sets the `CalendarConfig` keys for every Calendar and Range calendar below the calling component. Call it in
 * `setup`.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the calendar win over
 * it, and it wins over the app-wide `calendar` key of `provideConfig`. The `labels` merge one text at a time; a
 * `dayConfig` function is replaced as a whole.
 *
 * @param config - The config, a ref or a getter (a changed value reaches the mounted calendars).
 * @example
 * provideCalendarConfig({ firstDayOfWeek: 1, weekdayFormat: 'short' });
 */
export const provideCalendarConfig = calendar.provideConfig;

/**
 * Resolves the config of one calendar: its own values, the providers, the app-wide `calendar` key, the defaults.
 *
 * @internal
 */
export const useCalendarConfig = calendar.useConfig;
