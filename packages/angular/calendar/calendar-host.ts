import { InjectionToken, inject, signal, type Provider, type TemplateRef, type WritableSignal } from '@angular/core';
import type { CckCalendarCellContext } from './calendar-types';

/**
 * What a component around a calendar shares with it. The two calendar templates register here: the cell def and the
 * header template. A calendar provides its own host,
 * and a component that renders a calendar in its own template provides one too. A template is shown by the calendar
 * of the nearest host that has it.
 *
 * @internal
 */
export interface CckCalendarHost {
  /** The template of the day cell, when the author wrote one. */
  readonly cellTemplate: WritableSignal<TemplateRef<CckCalendarCellContext> | null>;
  /** The template of the header, when the author wrote one. */
  readonly headerTemplate: WritableSignal<TemplateRef<void> | null>;
  /**
   * Runs when the user picks the value that the calendar holds already. The calendar itself reports nothing for it, and
   * a picker around it closes.
   */
  readonly pickedAgain: WritableSignal<((event: Event) => void) | null>;
}

/**
 * The host of the calendar templates. Provide it with `provideCckCalendarHost()` in a component that renders a
 * calendar in its own template, so the cell def and the header template written as children of that component
 * render in its calendar.
 *
 * @internal
 */
export const CCK_CALENDAR_HOST = new InjectionToken<CckCalendarHost>('CCK_CALENDAR_HOST');

/**
 * Finds the nearest host of the calendar templates.
 *
 * @param part - The template directive's name, for the error message.
 * @returns The host.
 * @internal
 */
export function injectCckCalendarHost(part: string): CckCalendarHost {
  const host = inject(CCK_CALENDAR_HOST, { optional: true });
  if (!host) {
    throw new Error(
      `CocoKits: ${part} must be placed inside a <cck-calendar> or a component that provides a calendar host.`,
    );
  }
  return host;
}

/**
 * Provides a new host of the calendar templates for the component that lists it in `providers`.
 *
 * @returns The provider.
 * @example
 * providers: [provideCckCalendarHost()]
 * @internal
 */
export function provideCckCalendarHost(): Provider {
  return {
    provide: CCK_CALENDAR_HOST,
    useFactory: (): CckCalendarHost => ({
      cellTemplate: signal(null),
      headerTemplate: signal(null),
      pickedAgain: signal(null),
    }),
  };
}
