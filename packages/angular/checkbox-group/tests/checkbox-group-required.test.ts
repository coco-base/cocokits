import { render, screen } from '@testing-library/angular';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { describe, expect, it } from 'vitest';
import { CckCheckboxGroupImports } from '../index';

const imports = [...CckCheckboxGroupImports, ...CckCheckboxImports, ...CckFormFieldImports, ...CckLabelImports];

/** One group: own `required`, the field's, both or neither; nothing checked or one checked. */
const cases = [
  { name: 'own required', own: true, field: false },
  { name: 'field required', own: false, field: true },
  { name: 'both', own: true, field: true },
  { name: 'neither', own: false, field: false },
] as const;

describe('Checkbox group required', () => {
  for (const { name, own, field } of cases) {
    const required = own || field;
    for (const checked of [[], ['ham']] as const) {
      it(`${name}, ${checked.length === 0 ? 'nothing' : 'one'} checked: data-required ${String(required)}, data-invalid ${String(required && checked.length === 0)}`, async () => {
        const template = `<cck-form-field ${field ? 'required' : ''}>
          <label cckLabel>Toppings</label>
          <cck-checkbox-group name="toppings" ${own ? 'required' : ''} [value]="value">
            <cck-checkbox submitValue="ham">Ham</cck-checkbox>
          </cck-checkbox-group>
        </cck-form-field>`;
        await render(template, { imports, componentProperties: { value: checked } });
        const group = screen.getByRole('group');
        expect(group.hasAttribute('data-required')).toBe(required);
        expect(group.hasAttribute('data-invalid')).toBe(required && checked.length === 0);
        expect(group.hasAttribute('required')).toBe(false);
        expect(group.hasAttribute('aria-required')).toBe(false);
      });
    }
  }
});
