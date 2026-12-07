import { screen } from '@testing-library/angular';
import { vi } from 'vitest';
import { stubOverlayApis } from './overlay-stubs';

/** The value, or a failed test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected the value to exist.');
  return value;
}

/** Stubs the overlay APIs jsdom lacks; call in `beforeEach`. */
export const stubOverlay = (): ReturnType<typeof vi.fn> => stubOverlayApis();

/** The editable segment of a unit. */
export const segment = (unit: string): HTMLElement =>
  must(document.querySelector<HTMLElement>(`[role="spinbutton"][data-type="${unit}"]`));

/** The trigger of the picker (the one combobox). */
export const trigger = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('combobox');

/** The picker root. */
export const root = (): HTMLElement => must(document.querySelector<HTMLElement>('cck-time-picker'));

/** The text of every option of the open list. */
export const optionTexts = (): string[] => screen.getAllByRole('option').map((option) => option.textContent.trim());

/** The text of the option that the trigger names with `aria-activedescendant`. */
export const activeText = (): string =>
  document.getElementById(trigger().getAttribute('aria-activedescendant') ?? '')?.textContent.trim() ?? '';
