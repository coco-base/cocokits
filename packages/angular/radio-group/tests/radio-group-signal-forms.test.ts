import { Component, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckFieldErrorImports } from '@cocokits/angular/field-error';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { CckRadioImports } from '@cocokits/angular/radio';
import { describe, expect, it } from 'vitest';
import { CckRadioGroupImports } from '../index';

@Component({
  imports: [
    FormField,
    FormRoot,
    ...CckRadioGroupImports,
    ...CckRadioImports,
    ...CckFormFieldImports,
    ...CckLabelImports,
    ...CckFieldErrorImports,
  ],
  template: `
    <form [formRoot]="f">
      <cck-form-field required>
        <label cckLabel>Plan</label>
        <cck-radio-group [formField]="f.plan">
          <cck-radio submitValue="free">Free</cck-radio>
          <cck-radio submitValue="pro">Pro</cck-radio>
        </cck-radio-group>
        <cck-field-error>Pick a plan.</cck-field-error>
      </cck-form-field>
      <button type="submit">send</button>
      <button type="button" (click)="clear()">clear</button>
      <button type="button">after</button>
    </form>
  `,
})
class Host {
  readonly state = signal<{ plan: string }>({ plan: '' });
  readonly f = form(
    this.state,
    (path) => {
      required(path.plan);
    },
    { submission: { action: () => Promise.resolve(undefined) } },
  );

  clear(): void {
    this.f().reset({ plan: '' });
  }
}

describe('Radio group with Signal Forms reset', () => {
  const error = (container: Element): string => container.querySelector('cck-field-error')?.textContent.trim() ?? '';

  it.each(['after', 'send'])('hides the error again when the signal form is reset after %s', async (button) => {
    const user = userEvent.setup();
    const { container } = await render(Host);
    if (button === 'after') screen.getByRole<HTMLInputElement>('radio', { name: 'Free' }).focus();
    await user.click(screen.getByRole('button', { name: button }));
    expect(error(container)).toBe('Pick a plan.');
    await user.click(screen.getByRole('button', { name: 'clear' }));
    await waitFor(() => {
      expect(error(container)).toBe('');
    });
  });

  it('shows no error when the focus leaves and Reset is pressed in one turn', async () => {
    const { container } = await render(Host);
    const first = screen.getByRole<HTMLInputElement>('radio', { name: 'Free' });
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
