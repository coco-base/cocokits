import { screen } from '@testing-library/angular';

/** The value, or a failed test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected the value to exist.');
  return value;
}

/** The editable segment of a unit; its name starts with the unit name. */
export const segment = (unit: string): HTMLElement =>
  screen.getByRole('spinbutton', { name: new RegExp(`^${unit}`, 'i') });

/** The text of every segment of a root, in order. */
export const texts = (root: Element): string[] => Array.from(root.children).map((child) => child.textContent);

export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
