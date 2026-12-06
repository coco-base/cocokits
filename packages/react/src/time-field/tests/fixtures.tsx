import { screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { TimeField, type TimeFieldRootProps } from '../index';

/** A Time field with a name, so the tests find its group. */
export function Clock(props: Partial<TimeFieldRootProps>): ReactElement {
  return <TimeField.Root aria-label="Start" locale="en-US" {...props} />;
}

export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
}
export const group = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-time-field'));
export const spinbuttons = (): HTMLElement[] => screen.getAllByRole('spinbutton');
/** The segment of a unit (`hour`, `minute`, `second`, `dayPeriod`); the names come from the locale. */
export const segment = (type: string): HTMLElement =>
  must(spinbuttons().find((element) => element.dataset.type === type));
export const types = (): (string | undefined)[] => spinbuttons().map((element) => element.dataset.type);
export const shown = (): string[] => spinbuttons().map((element) => element.textContent);
export const hiddenInputs = (): HTMLInputElement[] => [
  ...document.querySelectorAll<HTMLInputElement>('input[aria-hidden="true"]'),
];
/** The time of day of a date as `HH:mm:ss`. */
export const hms = (date: Date | null): string | null =>
  date === null
    ? null
    : [date.getHours(), date.getMinutes(), date.getSeconds()].map((part) => String(part).padStart(2, '0')).join(':');
