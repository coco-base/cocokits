import { h, type VNode } from 'vue';
import { CalendarRoot, RangeCalendarRoot } from '../index';

/** A fixed start date so no test reads the clock. */
export const START = new Date(2026, 11, 6);

/** A calendar on December 2026; `props` go on the root. */
export function example(props: Record<string, unknown> = {}, slots?: () => VNode | VNode[]): VNode {
  return h(CalendarRoot, { 'aria-label': 'Appointment date', defaultFocusedValue: START, ...props }, slots);
}

/** A range calendar on December 2026. */
export function rangeExample(props: Record<string, unknown> = {}, slots?: () => VNode | VNode[]): VNode {
  return h(RangeCalendarRoot, { 'aria-label': 'Trip dates', defaultFocusedValue: START, ...props }, slots);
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

/** The visible heading text. */
export const heading = (): string => document.querySelector('.cck-calendar__heading')?.textContent ?? '';

/** The previous page button. */
export const prev = (): HTMLElement => query('.cck-calendar__prev-trigger');

/** The next page button. */
export const next = (): HTMLElement => query('.cck-calendar__next-trigger');

/** The view button. */
export const viewTrigger = (): HTMLElement => query('.cck-calendar__view-trigger');

/** The `data-value` of the focused element. */
export const focusedDay = (): string | null => document.activeElement?.getAttribute('data-value') ?? null;

/** The first element that matches, or a thrown error: a test reads it without optional chaining. */
export function query(selector: string, parent: ParentNode = document): HTMLElement {
  const found = parent.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new Error(`Nothing matches ${selector}`);
  return found;
}
