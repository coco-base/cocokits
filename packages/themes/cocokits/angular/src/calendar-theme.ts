import { Directive, forwardRef, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type CalendarOptions = CocokitsThemeConfig['components']['calendar'];

/** The `dayTone` values of the cocokits theme. */
export type CckCalendarDayTone = CalendarOptions['dayTone']['values'][number];

/**
 * The cocokits theme option of a day button you write yourself in a `*cckCalendarCellDef` template. It sits on the
 * same element as the base `button[cckCalendarCellTrigger]` and provides the value to it; the base renders the
 * `data-day-tone` attribute on the button. The day config of the calendar (`tone`) names the tone of a day too, and
 * its value wins. The option resolves in order: the day config, the input, then the `provideCckTheme` override, then
 * the config default (no attribute); `null` removes the attribute. The theme needs `provideCckTheme`; without it no
 * theme attribute renders.
 *
 * @example
 * <button cckCalendarCellTrigger dayTone="holiday" *cckCalendarCellDef="let cell">{{ cell.text }}</button>
 * @cckPart cellTrigger
 */
@Directive({
  selector: 'button[cckCalendarCellTrigger]',
  host: {
    '[attr.daytone]': 'null',
  },
  providers: [
    provideThemeOptions(
      'calendar',
      forwardRef(() => CckCalendarCellTriggerTheme),
      (theme: CckCalendarCellTriggerTheme) => ({ dayTone: theme.dayTone }),
    ),
  ],
})
export class CckCalendarCellTriggerTheme {
  /**
   * Tone of the day, set on a day button you write yourself.
   */
  readonly dayTone = input<CckCalendarDayTone | null>();
}
