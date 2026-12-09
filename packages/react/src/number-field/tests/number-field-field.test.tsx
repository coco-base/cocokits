// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { NumberField } from '../index';
import { Field, group, spin } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function InField({ inputProps, ...own }: Record<string, unknown>): ReactElement {
  return (
    <StrictMode>
      <FormField
        id="qty"
        data-testid="field"
        label={<Label>Quantity</Label>}
        hint={<Hint>Pick one.</Hint>}
        error={<FieldError>Too many.</FieldError>}
        {...own}
      >
        <NumberField.Root defaultValue={2}>
          <NumberField.Input {...(inputProps as object)} />
        </NumberField.Root>
      </FormField>
    </StrictMode>
  );
}

describe('NumberField in a FormField', () => {
  it('makes the input the control: label for, id, name and description', () => {
    render(<InField />);
    expect(spin().id).toBe('qty-control');
    expect(screen.getByText('Quantity').getAttribute('for')).toBe('qty-control');
    expect(screen.getByRole('spinbutton', { name: 'Quantity' })).toBe(spin());
    expect(spin().getAttribute('aria-describedby')).toContain('qty-hint-1');
  });

  it('keeps the author description first', () => {
    render(<InField inputProps={{ 'aria-describedby': 'mine' }} />);
    expect(spin().getAttribute('aria-describedby')?.split(' ')[0]).toBe('mine');
  });

  it('follows an id of the root with the Label', () => {
    render(
      <FormField label={<Label>Quantity</Label>}>
        <NumberField.Root id="own-id">
          <NumberField.Input />
        </NumberField.Root>
      </FormField>,
    );
    expect(spin().id).toBe('own-id');
    expect(screen.getByText('Quantity').getAttribute('for')).toBe('own-id');
  });

  it('shows data-filled and the facts of the field on the root', async () => {
    const user = userEvent.setup();
    render(<InField required />);
    expect(group().hasAttribute('data-filled')).toBe(true);
    expect(group().hasAttribute('data-required')).toBe(true);
    expect(screen.getByTestId('field').hasAttribute('data-filled')).toBe(true);
    await user.click(spin());
    expect(screen.getByTestId('field').hasAttribute('data-focused')).toBe(true);
    expect(group().hasAttribute('data-focused')).toBe(true);
  });

  it('takes the disabled and invalid facts of the field', () => {
    render(<InField disabled invalid />);
    expect(spin().disabled).toBe(true);
    expect(group().hasAttribute('data-disabled')).toBe(true);
    expect(group().hasAttribute('data-invalid')).toBe(true);
  });

  it('focuses the input when the label is pressed', async () => {
    const user = userEvent.setup();
    render(<InField />);
    await user.click(screen.getByText('Quantity'));
    expect(document.activeElement).toBe(spin());
  });

  it('warns once in development when nothing names the input', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<Field />);
    expect(warn).not.toHaveBeenCalled();
    cleanup();
    render(
      <NumberField.Root>
        <NumberField.Input />
      </NumberField.Root>,
    );
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('NumberField has no accessible name'));
  });
});
