import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckFieldErrorImports } from '@cocokits/angular/field-error';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { describe, expect, it } from 'vitest';
import { CckCheckboxGroupImports } from '../index';

/** An author with controlled form state: the app holds `touched` and `submitted` and clears both on its Reset. */
@Component({
  imports: [
    ...CckCheckboxGroupImports,
    ...CckCheckboxImports,
    ...CckFormFieldImports,
    ...CckLabelImports,
    ...CckFieldErrorImports,
  ],
  template: `
    <form (submit)="submit($event)">
      <cck-form-field required>
        <label cckLabel>Toppings</label>
        <cck-checkbox-group [touched]="touched()" [submitted]="submitted()" (touch)="touched.set(true)">
          <cck-checkbox submitValue="ham">Ham</cck-checkbox>
          <cck-checkbox submitValue="corn">Corn</cck-checkbox>
        </cck-checkbox-group>
        <cck-field-error>Pick one.</cck-field-error>
      </cck-form-field>
      <button type="submit">send</button>
      <button type="button" (click)="startOver()">start over</button>
      <button type="button">after</button>
    </form>
  `,
})
class Controlled {
  readonly touched = signal(false);
  readonly submitted = signal(false);

  submit(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
  }

  startOver(): void {
    this.touched.set(false);
    this.submitted.set(false);
  }
}

const error = (container: Element): string => container.querySelector('cck-field-error')?.textContent.trim() ?? '';

describe('Checkbox group with controlled form state', () => {
  it('shows the error after a submit, and hides it when touched and submitted go false with the value unchanged', async () => {
    const user = userEvent.setup();
    const { container } = await render(Controlled);
    await user.click(screen.getByRole('button', { name: 'send' }));
    expect(error(container)).toBe('Pick one.');
    await user.click(screen.getByRole('button', { name: 'start over' }));
    expect(error(container)).toBe('');
    const field = container.querySelector('cck-form-field');
    expect(field?.hasAttribute('data-submitted')).toBe(false);
    expect(field?.hasAttribute('data-touched')).toBe(false);
  });

  it('shows the error after the focus left, and hides it when touched and submitted go false', async () => {
    const user = userEvent.setup();
    const { container } = await render(Controlled);
    screen.getByRole<HTMLInputElement>('checkbox', { name: 'Ham' }).focus();
    await user.click(screen.getByRole('button', { name: 'after' }));
    expect(error(container)).toBe('Pick one.');
    await user.click(screen.getByRole('button', { name: 'start over' }));
    expect(error(container)).toBe('');
  });

  it('keeps the error when the user changes the value after a submit', async () => {
    const user = userEvent.setup();
    const { container } = await render(Controlled);
    await user.click(screen.getByRole('button', { name: 'send' }));
    await user.click(screen.getByRole('checkbox', { name: 'Ham' }));
    await user.click(screen.getByRole('checkbox', { name: 'Ham' }));
    expect(error(container)).toBe('Pick one.');
  });

  it('lets a given submitted of false win over the own submit state', async () => {
    const user = userEvent.setup();
    const { container } = await render(
      `<form (submit)="$event.preventDefault()">
        <cck-form-field required>
          <label cckLabel>Toppings</label>
          <cck-checkbox-group [submitted]="false"><cck-checkbox submitValue="ham">Ham</cck-checkbox></cck-checkbox-group>
          <cck-field-error>Pick one.</cck-field-error>
        </cck-form-field>
        <button type="submit">send</button>
      </form>`,
      {
        imports: [
          ...CckCheckboxGroupImports,
          ...CckCheckboxImports,
          ...CckFormFieldImports,
          ...CckLabelImports,
          ...CckFieldErrorImports,
        ],
      },
    );
    await user.click(screen.getByRole('button', { name: 'send' }));
    expect(error(container)).toBe('');
  });
});

describe('Checkbox group with a reset() in the submit handler', () => {
  it('stays without the submitted state and the error, and shows them on a later submit without the reset()', async () => {
    const { container, fixture } = await render(
      `<form aria-label="f" novalidate (submit)="$event.preventDefault(); clear && group.reset()">
        <cck-form-field required>
          <label cckLabel>Toppings</label>
          <cck-checkbox-group #group="cckCheckboxGroup">
            <cck-checkbox submitValue="ham">Ham</cck-checkbox>
            <cck-checkbox submitValue="corn">Corn</cck-checkbox>
          </cck-checkbox-group>
          <cck-field-error>Pick one.</cck-field-error>
        </cck-form-field>
      </form>`,
      {
        imports: [
          ...CckCheckboxGroupImports,
          ...CckCheckboxImports,
          ...CckFormFieldImports,
          ...CckLabelImports,
          ...CckFieldErrorImports,
        ],
        componentProperties: { clear: true },
      },
    );
    const field = container.querySelector('cck-form-field');
    const form = screen.getByRole<HTMLFormElement>('form');
    form.requestSubmit();
    await fixture.whenStable();
    expect(field?.hasAttribute('data-submitted')).toBe(false);
    expect(error(container)).toBe('');
    fixture.componentInstance.clear = false;
    form.requestSubmit();
    await fixture.whenStable();
    expect(field?.hasAttribute('data-submitted')).toBe(true);
    expect(error(container)).toBe('Pick one.');
  });
});

describe('Checkbox group with a checkbox added after a submit', () => {
  it('keeps the submitted state', async () => {
    const { container, fixture, rerender } = await render(
      `<form aria-label="f" novalidate (submit)="$event.preventDefault()">
        <cck-form-field>
          <cck-checkbox-group aria-label="Toppings">
            <cck-checkbox submitValue="ham">Ham</cck-checkbox>
            @if (more) {
              <cck-checkbox submitValue="corn">Corn</cck-checkbox>
            }
          </cck-checkbox-group>
        </cck-form-field>
      </form>`,
      {
        imports: [...CckCheckboxGroupImports, ...CckCheckboxImports, ...CckFormFieldImports],
        componentProperties: { more: false },
      },
    );
    screen.getByRole<HTMLFormElement>('form').requestSubmit();
    await fixture.whenStable();
    await rerender({ componentProperties: { more: true } });
    await fixture.whenStable();
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(container.querySelector('cck-form-field')?.hasAttribute('data-submitted')).toBe(true);
  });
});

describe('Checkbox group whose touched goes off after a submit', () => {
  const setup = async (): Promise<{
    field: Element | null;
    checkbox: Element | null;
    form: HTMLFormElement;
    setTouched: (touched: boolean) => Promise<void>;
    settle: () => Promise<unknown>;
  }> => {
    const { container, fixture, rerender } = await render(
      `<form aria-label="f" novalidate (submit)="$event.preventDefault()">
        <cck-form-field>
          <cck-checkbox-group aria-label="Toppings" [touched]="touched">
            <cck-checkbox submitValue="ham">Ham</cck-checkbox>
          </cck-checkbox-group>
        </cck-form-field>
      </form>`,
      {
        imports: [...CckCheckboxGroupImports, ...CckCheckboxImports, ...CckFormFieldImports],
        componentProperties: { touched: true },
      },
    );
    return {
      field: container.querySelector('cck-form-field'),
      checkbox: container.querySelector('cck-checkbox'),
      form: screen.getByRole<HTMLFormElement>('form'),
      setTouched: async (touched) => {
        await rerender({ componentProperties: { touched } });
        await fixture.whenStable();
      },
      settle: () => fixture.whenStable(),
    };
  };

  it('drops the submitted state, and shows it again on the next submit', async () => {
    const { field, form, setTouched, settle } = await setup();
    form.requestSubmit();
    await settle();
    expect(field?.hasAttribute('data-submitted')).toBe(true);
    await setTouched(false);
    expect(field?.hasAttribute('data-submitted')).toBe(false);
    form.requestSubmit();
    await settle();
    expect(field?.hasAttribute('data-submitted')).toBe(true);
  });

  it('keeps the submitted state that each checkbox shows, until the form is reset', async () => {
    const { field, checkbox, form, settle } = await setup();
    for (let round = 0; round < 2; round++) {
      form.requestSubmit();
      await settle();
      expect(checkbox?.hasAttribute('data-submitted')).toBe(true);
      expect(field?.hasAttribute('data-submitted')).toBe(true);
      form.reset();
      await new Promise((resolve) => setTimeout(resolve, 0)); // the reset is answered in the next task
      await settle();
      expect(checkbox?.hasAttribute('data-submitted')).toBe(false);
      expect(field?.hasAttribute('data-submitted')).toBe(false);
    }
  });
});
