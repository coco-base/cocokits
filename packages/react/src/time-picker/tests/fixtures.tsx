import { screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { vi } from 'vitest';
import { TimePicker, type TimePickerRootProps } from '../index';

/** A Time picker with a name, so the tests find its group. */
export function Picker(props: Partial<TimePickerRootProps>): ReactElement {
  return <TimePicker.Root aria-label="Start" locale="en-US" {...props} />;
}

export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
}
export const root = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-time-picker'));
export const trigger = (): HTMLButtonElement =>
  must(document.querySelector<HTMLButtonElement>('.cck-time-picker__trigger'));
export const spinbuttons = (): HTMLElement[] => screen.getAllByRole('spinbutton');
export const segment = (type: string): HTMLElement =>
  must(spinbuttons().find((element) => element.dataset.type === type));
export const types = (): (string | undefined)[] => spinbuttons().map((element) => element.dataset.type);
export const optionTexts = (): string[] => screen.getAllByRole('option').map((option) => option.textContent.trim());
/** The text of the option the trigger names as its active descendant. */
export const activeText = (): string | undefined => {
  const id = trigger().getAttribute('aria-activedescendant');
  return id === null ? undefined : document.getElementById(id)?.textContent.trim();
};
export const hiddenInput = (): HTMLInputElement | null =>
  document.querySelector<HTMLInputElement>('input[aria-hidden="true"]');
export const hms = (date: Date | null): string | null =>
  date === null
    ? null
    : [date.getHours(), date.getMinutes(), date.getSeconds()].map((part) => String(part).padStart(2, '0')).join(':');

/**
 * jsdom has no top layer and no `scrollIntoView`: emulate `showPopover` (the portal host) and `scrollIntoView`. Call
 * it in `beforeEach`.
 */
export function stubTopLayer(): void {
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  Element.prototype.scrollIntoView = vi.fn();
}
