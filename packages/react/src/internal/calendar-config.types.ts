import type { CalendarConfig } from '@cocokits/machines/calendar';

export type { CalendarConfig };

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Calendar and Range calendar, as the app-wide `calendar` key. */
    readonly calendar?: CalendarConfig | undefined;
  }
}
