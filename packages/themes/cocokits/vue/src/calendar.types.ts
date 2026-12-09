import type { CalendarCellTriggerProps as BaseCalendarCellTriggerProps } from '@cocokits/vue/calendar';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type CalendarOptions = CocokitsThemeConfig['components']['calendar'];

/** The `dayTone` values of the cocokits theme. */
export type CalendarDayTone = CalendarOptions['dayTone']['values'][number];

/**
 * Props of the cocokits CalendarCellTrigger, for the Calendar and the Range calendar. It renders the base
 * CalendarCellTrigger and supplies `dayTone` to it, which renders `data-day-tone` on the button. The day config of
 * the calendar (`tone`) names the tone of a day too, and its value wins. The option resolves as day config, then own
 * option, then `ThemeProvider` override, then config default (no attribute); `null` removes the attribute. Native
 * attributes and listeners fall through to the base.
 *
 * @example
 * <CalendarCellTrigger day-tone="holiday" />
 * @cckPart cellTrigger
 */
export interface CalendarCellTriggerProps extends BaseCalendarCellTriggerProps {
  /**
   * Tone of the day, set on a day button you write yourself.
   */
  readonly dayTone?: CalendarDayTone | null | undefined;
}
