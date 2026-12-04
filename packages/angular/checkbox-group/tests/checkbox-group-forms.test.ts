import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckFieldErrorImports } from '@cocokits/angular/field-error';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { describe, expect, it } from 'vitest';
import { CckCheckboxGroupImports } from '../index';

const imports = [
  ...CckCheckboxGroupImports,
  ...CckCheckboxImports,
  ...CckFormFieldImports,
  ...CckLabelImports,
  ...CckFieldErrorImports,
  FormsModule,
  ReactiveFormsModule,
];

const boxes = '<cck-checkbox submitValue="ham">Ham</cck-checkbox><cck-checkbox submitValue="corn">Corn</cck-checkbox>';

const form = (groupAttributes: string): string =>
  `<form (submit)="$event.preventDefault()">
    <cck-form-field id="f" required>
      <label cckLabel>Toppings</label>
      <cck-checkbox-group ${groupAttributes}>${boxes}</cck-checkbox-group>
      <cck-field-error>Pick one.</cck-field-error>
    </cck-form-field>
    <button type="submit">send</button>
    <button type="reset">clear</button>
    <button type="button">after</button>
  </form>`;

const bindings = {
  ngModel: 'name="toppings" [(ngModel)]="model"',
  reactive: '[formControl]="control"',
} as const;

describe.each(Object.entries(bindings))('Checkbox group in a field with %s', (_name, attributes) => {
  const setup = () =>
    render(form(attributes), { imports, componentProperties: { model: [], control: new FormControl<string[]>([]) } });
  const state = (container: Element): HTMLElement => {
    const element = container.querySelector<HTMLElement>('cck-form-field');
    if (!element) throw new Error('No field.');
    return element;
  };
  const error = (container: Element): string => container.querySelector('cck-field-error')?.textContent.trim() ?? '';

  it('is touched, and shows the field error, once the focus has left it', async () => {
    const user = userEvent.setup();
    const { container } = await setup();
    screen.getByRole<HTMLInputElement>('checkbox', { name: 'Ham' }).focus();
    expect(state(container).hasAttribute('data-touched')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'after' }));
    expect(state(container).hasAttribute('data-touched')).toBe(true);
    expect(state(container).hasAttribute('data-invalid')).toBe(true);
    expect(error(container)).toBe('Pick one.');
  });

  it('is submitted after a submit of the form, and a reset clears it', async () => {
    const user = userEvent.setup();
    const { container } = await setup();
    expect(state(container).hasAttribute('data-submitted')).toBe(false);
    await user.click(screen.getByRole('button', { name: 'send' }));
    expect(state(container).hasAttribute('data-submitted')).toBe(true);
    expect(error(container)).toBe('Pick one.');
    await user.click(screen.getByRole('button', { name: 'clear' }));
    await waitFor(() => {
      expect(state(container).hasAttribute('data-submitted')).toBe(false);
    });
    expect(state(container).hasAttribute('data-touched')).toBe(false);
  });
});

describe.each(Object.entries(bindings))('Checkbox group form state with %s', (_name, attributes) => {
  const setup = () =>
    render(form(attributes), { imports, componentProperties: { model: [], control: new FormControl<string[]>([]) } });
  const error = (container: Element): string => container.querySelector('cck-field-error')?.textContent.trim() ?? '';

  it('clears the error when the form is reset natively after the focus left', async () => {
    const user = userEvent.setup();
    const { container } = await setup();
    screen.getByRole<HTMLInputElement>('checkbox', { name: 'Ham' }).focus();
    await user.click(screen.getByRole('button', { name: 'after' }));
    expect(error(container)).toBe('Pick one.');
    container.querySelector('form')?.reset();
    await waitFor(() => {
      expect(error(container)).toBe('');
    });
  });

  it('clears the error when the form is reset natively after a submit', async () => {
    const user = userEvent.setup();
    const { container } = await setup();
    await user.click(screen.getByRole('button', { name: 'send' }));
    expect(error(container)).toBe('Pick one.');
    container.querySelector('form')?.reset();
    await waitFor(() => {
      expect(error(container)).toBe('');
    });
  });

  it('keeps the error when the user changes the value after a submit', async () => {
    const user = userEvent.setup();
    const { container } = await setup();
    await user.click(screen.getByRole('button', { name: 'send' }));
    await user.click(screen.getByRole('checkbox', { name: 'Ham' }));
    await user.click(screen.getByRole('checkbox', { name: 'Ham' }));
    expect(error(container)).toBe('Pick one.');
  });
});
