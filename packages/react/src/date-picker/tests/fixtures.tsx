import { act, screen } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { vi } from 'vitest';
import { DatePicker, DateRangePicker, type DatePickerRootProps, type DateRangePickerRootProps } from '../index';

/** A Date picker with a name and a fixed locale, so the tests find its parts. */
export function Picker(props: Partial<DatePickerRootProps>): ReactElement {
  return <DatePicker.Root aria-label="Visit" locale="en-US" {...props} />;
}

/** A Date range picker with a name and a fixed locale. */
export function RangePicker(props: Partial<DateRangePickerRootProps>): ReactElement {
  return <DateRangePicker.Root aria-label="Trip" locale="en-US" {...props} />;
}

/** The two fields of a range picker with what belongs between them. */
export function RangeParts(): ReactNode {
  return (
    <>
      <DateRangePicker.Field position="start" />
      <DateRangePicker.Separator />
      <DateRangePicker.Field position="end" />
    </>
  );
}

export const must = <T,>(value: T | null | undefined): T => {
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
export const ymd = (date: Date | null): string | null =>
  date === null
    ? null
    : `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
/** The day button of the open calendar by its date text, such as `'2026-12-10'`. */
export const dayButton = (iso: string): HTMLElement => {
  const [year, month, day] = iso.split('-').map(Number);
  const label = new Date(year, month - 1, day).getDate();
  const cell = [...document.querySelectorAll<HTMLElement>('.cck-calendar__cell-trigger')].find(
    (element) => element.textContent === String(label) && element.dataset.outside === undefined,
  );
  return must(cell);
};
/** Resolves after the next task. */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
/** Lets the frames of the open focus run. */
export const frames = async (count = 3): Promise<void> => {
  for (let index = 0; index < count; index += 1) {
    await act(async () => {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => {
          resolve();
        }),
      );
    });
  }
};

/**
 * jsdom has no top layer: emulate `:modal` and `showPopover`, which the portal host needs. Call it in `beforeEach`;
 * `vi.restoreAllMocks()` in `afterEach` undoes the spy.
 */
export function stubTopLayer(): void {
  const matches = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return matches.call(this, selector);
  });
  // jsdom hides `[popover]` until it is shown; showing it makes the content reachable by role.
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
}
