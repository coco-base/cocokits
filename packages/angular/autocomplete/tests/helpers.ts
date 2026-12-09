import { screen, waitFor } from '@testing-library/angular';
import { expect } from 'vitest';

/** Returns the value, or fails the test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
}

/** The Autocomplete input. */
export const input = (): HTMLInputElement => screen.getByRole('combobox');

/** Resolves once the list is out of the document. */
export const gone = (): Promise<void> =>
  waitFor(() => {
    expect(screen.queryByRole('listbox')).toBeNull();
  });

/** The visible options: not `hidden`, by their text. */
export const visibleOptions = (): string[] =>
  Array.from(document.querySelectorAll<HTMLElement>('[role=option]'))
    .filter((option) => !option.hidden)
    .map((option) => option.textContent.trim());

/** The text of the option the input points at with `aria-activedescendant`. */
export const activeName = (): string =>
  document.getElementById(input().getAttribute('aria-activedescendant') ?? '')?.textContent.trim() ?? '';
