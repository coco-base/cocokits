'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { CalendarConfig } from './calendar-config.types';

/** The built-in config of the Calendar and the Range calendar. */
const CALENDAR_DEFAULTS = { weekdayFormat: 'narrow', fixedWeeks: false } satisfies CalendarConfig;

const { ConfigProvider, useConfig } = createComponentConfig('calendar', CALENDAR_DEFAULTS);

/**
 * Gives the `CalendarConfig` keys, as props, to every Calendar and Range calendar inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the calendar win over
 * it, and it wins over the app-wide `calendar` key of `ConfigProvider`. The `labels` merge one text at a time; a
 * `dayConfig` function is replaced as a whole.
 *
 * @example
 * <CalendarConfigProvider firstDayOfWeek={1} weekdayFormat="short">
 *   <Calendar.Root aria-label="Appointment date" />
 * </CalendarConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const CalendarConfigProvider: ComponentConfigProvider<CalendarConfig> = ConfigProvider;

/** Reads the config of the calendar being rendered. @internal */
export const useCalendarConfig: ComponentConfigTools<CalendarConfig, 'weekdayFormat' | 'fixedWeeks'>['useConfig'] =
  useConfig;
