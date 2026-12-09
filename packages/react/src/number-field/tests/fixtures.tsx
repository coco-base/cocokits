import { screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { NumberField, type NumberFieldRootProps } from '../index';

/** The input. */
export const spin = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('spinbutton');

/** The root group. */
export const group = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-number-field'));

/** The increase button; a disabled one is still found. */
export const increase = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name: 'Increase' });

/** The decrease button. */
export const decrease = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name: 'Decrease' });

/** The value, or a thrown error when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected the element to exist.');
  return value;
}

/** The hidden inputs of the field. */
export const hiddenInputs = (): HTMLInputElement[] => [
  ...document.querySelectorAll<HTMLInputElement>('input[aria-hidden="true"]'),
];

/** Resolves after the next task. */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** A field with the input and both buttons. */
export function Field({
  inputProps,
  ...root
}: NumberFieldRootProps & { readonly inputProps?: Record<string, unknown> }): ReactElement {
  return (
    <NumberField.Root {...root}>
      <NumberField.Decrement />
      <NumberField.Input aria-label="Quantity" {...inputProps} />
      <NumberField.Increment />
    </NumberField.Root>
  );
}
