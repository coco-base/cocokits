'use client';

import type { ReactElement } from 'react';
import {
  Calendar as BaseCalendar,
  type CalendarCellTriggerProps as BaseCalendarCellTriggerProps,
} from '@cocokits/react/calendar';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type CalendarOptions = CocokitsThemeConfig['components']['calendar'];

/** The `dayTone` values of the cocokits theme. */
export type CalendarDayTone = CalendarOptions['dayTone']['values'][number];

/** Props of the themed {@link Calendar.CellTrigger}: the base props plus the cocokits `dayTone`. */
export interface CalendarCellTriggerProps extends BaseCalendarCellTriggerProps {
  /**
   * Tone of the day, set on a day button you write yourself.
   */
  readonly dayTone?: CalendarDayTone | null | undefined;
}

function ThemedCalendarCellTrigger({ dayTone, ...props }: CalendarCellTriggerProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="calendar" options={{ dayTone }}>
      <BaseCalendar.CellTrigger {...props} />
    </ThemeOptionsProvider>
  );
}

/**
 * The cocokits Calendar day button, for `Calendar` and `RangeCalendar`. It renders the base cell trigger and
 * supplies `dayTone` to it, which renders `data-day-tone` on the button. The day config of the calendar (`tone`)
 * names the tone of a day too, and its value wins. The option resolves in order: the day config, the prop, then the
 * `ThemeProvider` override, then the config default (no attribute); `null` removes the attribute. The theme needs a
 * `ThemeProvider`.
 *
 * @example
 * <Calendar.CellTrigger dayTone="holiday" />
 * @cckPart cellTrigger
 */
export const CalendarCellTrigger: ((props: CalendarCellTriggerProps) => ReactElement) & { displayName: string } =
  Object.assign(ThemedCalendarCellTrigger, { displayName: 'Calendar.CellTrigger' });
