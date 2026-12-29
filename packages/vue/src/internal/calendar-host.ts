import type { InjectionKey } from 'vue';

/** What a picker around a calendar wants to hear besides the events of the calendar. */
export interface CalendarHost {
  /** The user picked the value that the calendar holds already. The calendar itself reports nothing for it. */
  readonly onPickedAgain: () => void;
}

/** Injection key of the picker around a calendar. Not exported from any entry point. */
export const CALENDAR_HOST_KEY: InjectionKey<CalendarHost> = Symbol('cck-calendar-host');
