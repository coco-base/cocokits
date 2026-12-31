import type { OptionalOption } from './option-types';
import type { ThemeIconName } from './theme-icons';

/** The tone of a day: a holiday takes the danger text color. The base hands the value in from `dayConfig`. */
const CALENDAR_DAY_TONES = ['holiday'] as const;

/**
 * The options of the Calendar and the Range calendar (both read the key `calendar`). The three icons are the
 * theme's own; the author's content in a button wins. Not an interface: an interface has no index signature, which
 * `ThemeConfig` needs.
 */
export type CalendarOptions = Readonly<{
  /**
   * @cckValue holiday - The day has the holiday color.
   */
  dayTone: OptionalOption<typeof CALENDAR_DAY_TONES, readonly ['cellTrigger']>;
  icons: {
    readonly prevTrigger: ThemeIconName;
    readonly nextTrigger: ThemeIconName;
    readonly viewTriggerIcon: ThemeIconName;
  };
}>;

/** The options of the Calendar. */
export const calendarOptions: CalendarOptions = {
  dayTone: {
    attrName: 'day-tone',
    values: CALENDAR_DAY_TONES,
    default: null,
    partNames: ['cellTrigger'],
    description:
      'Tone of a day, set per day by the day config (`tone`) or on a cell you write yourself. Pair it with a description: a tone carries no meaning for assistive technology.',
  },
  icons: { prevTrigger: 'chevron-left', nextTrigger: 'chevron-right', viewTriggerIcon: 'chevron-down' },
};
