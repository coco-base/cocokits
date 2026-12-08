// The config lives in `internal/` so that other components (the Date picker) read it without a deep import.
export { provideCalendarConfig, useCalendarConfig } from '../internal/calendar-config';
export type { CalendarConfig } from '../internal/calendar-config';
