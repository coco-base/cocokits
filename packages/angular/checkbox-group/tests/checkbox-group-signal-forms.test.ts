import { Component, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckFieldErrorImports } from '@cocokits/angular/field-error';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { describe, expect, it } from 'vitest';
import { CckCheckboxGroupImports } from '../index';

@Component({
  imports: [
    FormField,
    FormRoot,
    ...CckCheckboxGroupImports,
    ...CckCheckboxImports,
    ...CckFormFieldImports,
    ...CckLabelImports,
    ...CckFieldErrorImports,
  ],
  template: `
    <form [formRoot]="f">
      <cck-form-field required>
        <label cckLabel>Toppings</label>
        <cck-checkbox-group [formField]="f.topics">
          <cck-checkbox submitValue="ham">Ham</cck-checkbox>
          <cck-checkbox submitValue="corn">Corn</cck-checkbox>
        </cck-checkbox-group>
        <cck-field-error>Pick one.</cck-field-error>
      </cck-form-field>
      <button type="submit">send</button>
      <button type="button" (click)="clear()">clear</button>
      <button type="button">after</button>
    </form>
  `,
})
class Host {
  readonly state = signal<{ topics: string[] }>({ topics: [] });
  readonly f = form(
    this.state,
    (path) => {
      required(path.topics);
    },
    { submission: { action: () => Promise.resolve(undefined) } },
  );

  clear(): void {
    this.f().reset({ topics: [] });
  }
}

describe('Checkbox group with Signal Forms', () => {
  const error = (container: Element): string => container.querySelector('cck-field-error')?.textContent.trim() ?? '';

  it('hides the error again when the signal form is reset after a leave', async () => {
    const user = userEvent.setup();
    const { container } = await render(Host);
    screen.getByRole<HTMLInputElement>('checkbox', { name: 'Ham' }).focus();
    await user.click(screen.getByRole('button', { name: 'after' }));
    expect(error(container)).toBe('Pick one.');
    await user.click(screen.getByRole('button', { name: 'clear' }));
    await waitFor(() => {
      expect(error(container)).toBe('');
    });
  });

  it('hides the error again when the signal form is reset after a submit', async () => {
    const user = userEvent.setup();
    const { container } = await render(Host);
    await user.click(screen.getByRole('button', { name: 'send' }));
    expect(error(container)).toBe('Pick one.');
    await user.click(screen.getByRole('button', { name: 'clear' }));
    await waitFor(() => {
      expect(error(container)).toBe('');
    });
  });

  it('shows no error when the focus leaves and Reset is pressed in one turn', async () => {
    const { container } = await render(Host);
    const first = screen.getByRole<HTMLInputElement>('checkbox', { name: 'Ham' });
    first.focus();
    // No render between the two: the field's touched goes true and false before the inputs change.
    first.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    screen.getByRole<HTMLButtonElement>('button', { name: 'clear' }).click();
    await waitFor(() => {
      expect(error(container)).toBe('');
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(error(container)).toBe('');
  });
});
