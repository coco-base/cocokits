import type { InjectionKey, Ref } from 'vue';
import type { DateRange } from '@cocokits/cdk/date';

/** What a picker around a calendar gives it, and wants to hear besides the events of the calendar. */
export interface CalendarHost {
  /** The value, which the picker keeps: the calendar keeps none of its own. */
  readonly value: Readonly<Ref<Date | DateRange | null>>;
  /** The user picked the value that the calendar holds already. The calendar itself reports nothing for it. */
  readonly onPickedAgain: () => void;
}

/** Injection key of the picker around a calendar. Not exported from any entry point. */
export const CALENDAR_HOST_KEY: InjectionKey<CalendarHost | undefined> = Symbol('cck-calendar-host');
