import { screen } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { DateFieldRoot } from '../index';

/** A Date field with a name, so the tests find its group. */
export const day = (props: Record<string, unknown> = {}): VNode =>
  h(DateFieldRoot, { 'aria-label': 'Day', locale: 'en-US', ...props });

export const must = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
};
export const group = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-date-field'));
export const segment = (name: string): HTMLElement =>
  screen.getByRole('spinbutton', { name: new RegExp(`^${name}`, 'i') });
export const spinbuttons = (): HTMLElement[] => screen.getAllByRole('spinbutton');
/** The segments of the root: its direct `span` children (the hidden input is not one). */
export const segments = (): HTMLElement[] =>
  [...group().children].filter((child): child is HTMLElement => child.tagName === 'SPAN');
export const texts = (): string[] => segments().map((child) => child.textContent);
/** The shown texts of the editable segments only. */
export const shown = (): string[] => spinbuttons().map((element) => element.textContent);
/** A date as `YYYY-MM-DD` in local time. */
export const ymd = (date: Date | null): string | null =>
  date === null
    ? null
    : `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Resolves after the next task, where the cdk reports a reset. */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** The hidden form inputs of the document. */
export const hiddenInputs = (): HTMLInputElement[] => [
  ...document.querySelectorAll<HTMLInputElement>('input[aria-hidden="true"]'),
];
