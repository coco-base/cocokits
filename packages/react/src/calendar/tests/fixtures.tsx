import { screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Calendar, RangeCalendar, type CalendarRootProps, type RangeCalendarRootProps } from '../index';

/** A fixed start date so no test reads the clock. */
export const START: Date = new Date(2026, 11, 6);

/** A calendar on December 2026. */
export function Example(props: CalendarRootProps): ReactElement {
  return <Calendar.Root aria-label="Appointment date" defaultFocusedValue={START} {...props} />;
}

/** A range calendar on December 2026. */
export function RangeExample(props: RangeCalendarRootProps): ReactElement {
  return <RangeCalendar.Root aria-label="Trip dates" defaultFocusedValue={START} {...props} />;
}

/** The cell button of an ISO day (the first match, which is the one of the month, not an outside day). */
export function day(iso: string): HTMLElement {
  const matches = [...document.querySelectorAll<HTMLElement>(`[data-value="${iso}"]`)];
  const own = matches.find((element) => !element.hasAttribute('data-outside-month')) ?? matches[0];
  if (!(own instanceof HTMLElement)) throw new Error(`No cell for ${iso}`);
  return own;
}

/** The ISO days whose cell is selected. */
export function selectedDays(): string[] {
  return [...document.querySelectorAll('[data-selected]')].map((element) => element.getAttribute('data-value') ?? '');
}

/** The button of the tab stop. */
export function tabStop(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.cck-calendar__cell-trigger[tabindex="0"]');
}

export const heading = (): string => document.querySelector('.cck-calendar__heading')?.textContent ?? '';
export const prev = (): HTMLElement => screen.getByRole('button', { name: /previous/i });
export const next = (): HTMLElement => screen.getByRole('button', { name: /next/i });

/** The first element that matches, or a thrown error: a test reads it without optional chaining. */
export function query(selector: string, parent: ParentNode = document): HTMLElement {
  const found = parent.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new Error(`Nothing matches ${selector}`);
  return found;
}
