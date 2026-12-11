import { screen } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { vi } from 'vitest';
import { DatePickerRoot, DateRangePickerRoot } from '../index';

export { mountView, view } from '../../internal/tests/mount-helpers';

/** A Date picker with a name and a fixed locale, so the tests find its parts. */
export const picker = (props: Record<string, unknown> = {}, slots?: () => VNode | VNode[]): VNode =>
  h(DatePickerRoot, { 'aria-label': 'Visit', locale: 'en-US', ...props }, slots);

/** A Date range picker with a name and a fixed locale. */
export const rangePicker = (props: Record<string, unknown> = {}, slots?: () => VNode | VNode[]): VNode =>
  h(DateRangePickerRoot, { 'aria-label': 'Trip', locale: 'en-US', ...props }, slots);

export const must = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
};

export const root = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-date-picker'));
export const trigger = (): HTMLElement => screen.getByRole('button', { name: 'Open calendar' });
export const content = (): HTMLElement | null => document.querySelector<HTMLElement>('.cck-date-picker__content');
export const spinbuttons = (): HTMLElement[] => screen.getAllByRole('spinbutton');
export const segment = (name: string, side?: string): HTMLElement =>
  screen.getByRole('spinbutton', { name: new RegExp(`^${name}${side === undefined ? '' : `, ${side}`}`, 'i') });
/** The shown texts of the editable segments only. */
export const shown = (): string[] => spinbuttons().map((element) => element.textContent);
export const hiddenInputs = (): HTMLInputElement[] => [
  ...document.querySelectorAll<HTMLInputElement>('input[aria-hidden="true"]'),
];
/** A date as `YYYY-MM-DD` in local time. */
export const ymd = (date: Date | null): string | null =>
  date === null
    ? null
    : `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
/** The day button of the open calendar by its ISO date, such as `'2026-12-10'`. */
export const dayButton = (iso: string): HTMLElement => {
  const matches = [...document.querySelectorAll<HTMLElement>(`[data-value="${iso}"]`)];
  return must(matches.find((element) => !element.hasAttribute('data-outside-month')) ?? matches[0]);
};
/** Resolves after the next task. */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
/** Lets the portal host, the post-render effects and the frames of the open focus settle. */
export async function settle(): Promise<void> {
  for (let round = 0; round < 3; round += 1) await new Promise((resolve) => setTimeout(resolve, 20));
}

/**
 * jsdom has no top layer and no resize observer: emulate `showPopover` and stub the observer, which the overlay needs.
 * Call it in `beforeEach`; `vi.unstubAllGlobals()` and `vi.restoreAllMocks()` in `afterEach` undo it.
 */
export function stubTopLayer(): void {
  HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement): void {
    this.style.display = 'block';
  };
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
  // The handle of the segment engine warns when a Date picker's field has no name of its own.
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
}
