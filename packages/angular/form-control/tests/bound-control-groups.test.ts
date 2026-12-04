import { NgControl, FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { render } from '@testing-library/angular';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckCheckboxGroupImports } from '@cocokits/angular/checkbox-group';
import { CckFieldErrorImports } from '@cocokits/angular/field-error';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { CckRadioImports } from '@cocokits/angular/radio';
import { CckRadioGroupImports } from '@cocokits/angular/radio-group';
import { describe, expect, it } from 'vitest';

const imports = [
  ...CckCheckboxGroupImports,
  ...CckCheckboxImports,
  ...CckRadioGroupImports,
  ...CckRadioImports,
  ...CckFormFieldImports,
  ...CckLabelImports,
  ...CckFieldErrorImports,
  FormsModule,
  ReactiveFormsModule,
];

const groups = {
  'checkbox group': (binding: string) =>
    `<cck-checkbox-group aria-label="Toppings" required ${binding}>
      <cck-checkbox submitValue="ham">Ham</cck-checkbox><cck-checkbox submitValue="corn">Corn</cck-checkbox>
    </cck-checkbox-group>`,
  'radio group': (binding: string) =>
    `<cck-radio-group aria-label="Plan" required ${binding}>
      <cck-radio submitValue="free">Free</cck-radio><cck-radio submitValue="pro">Pro</cck-radio>
    </cck-radio-group>`,
};
const bindings = {
  reactive: { binding: '[formControl]="control"', value: [] },
  template: { binding: 'name="group" [(ngModel)]="model"', value: [] },
};
const elements = { 'checkbox group': 'cck-checkbox-group', 'radio group': 'cck-radio-group' };

describe.each(Object.keys(groups) as (keyof typeof groups)[])('%s after a reset of the bound control', (group) => {
  it.each(Object.entries(bindings))(
    'shows no touched, submitted or error after a blocked submit and a blur in the turn of the reset (%s)',
    async (_name, { binding, value }) => {
      const { container, fixture } = await render(
        `<form (submit)="$event.preventDefault()">
          <cck-form-field id="f" required><label cckLabel>Group</label>${groups[group](binding)}
          <cck-field-error>Pick one.</cck-field-error></cck-form-field>
        </form>`,
        {
          imports,
          componentProperties: { model: group === 'radio group' ? null : value, control: new FormControl(null) },
        },
      );
      const field = container.querySelector<HTMLElement>('cck-form-field');
      const root = container.querySelector<HTMLElement>(elements[group]);
      const input = container.querySelector<HTMLInputElement>('input');
      const form = container.querySelector('form');
      if (!field || !root || !input || !form) throw new Error('Not rendered.');
      form.requestSubmit();
      form.checkValidity();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(container.querySelector('cck-field-error')?.textContent.trim(), 'shown first').toBe('Pick one.');
      // Both happen before a render: the own state must not wait for the inputs.
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      fixture.debugElement
        .query((element) => element.nativeElement === root)
        .injector.get(NgControl)
        .control?.reset();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(container.querySelector('cck-field-error')?.textContent.trim(), 'error').toBe('');
      expect(field.hasAttribute('data-touched'), 'touched').toBe(false);
      expect(field.hasAttribute('data-submitted'), 'submitted').toBe(false);
    },
  );
});
