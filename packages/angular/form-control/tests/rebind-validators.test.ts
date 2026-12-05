import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render } from '@testing-library/angular';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckCheckboxGroupImports } from '@cocokits/angular/checkbox-group';
import { CckInputImports } from '@cocokits/angular/input';
import { CckRadioImports } from '@cocokits/angular/radio';
import { CckRadioGroupImports } from '@cocokits/angular/radio-group';
import { describe, expect, it } from 'vitest';

const imports = [
  ReactiveFormsModule,
  ...CckInputImports,
  ...CckCheckboxGroupImports,
  ...CckCheckboxImports,
  ...CckRadioGroupImports,
  ...CckRadioImports,
];

/**
 * One row per caller of the bound-control watch: the base of the single controls and the two groups. `minlength`
 * stands for every validator directive: the forms library binds `required` itself on a `[formControl]`.
 */
const places = {
  input: {
    template: '<input cckInput [formControl]="control()" [minlength]="min()" aria-label="Input" />',
    value: 'ab',
  },
  'checkbox group': {
    template: `<cck-checkbox-group [formControl]="control()" [minlength]="min()" aria-label="G">
      <cck-checkbox submitValue="a">A</cck-checkbox></cck-checkbox-group>`,
    value: ['a'],
  },
  'radio group': {
    template: `<cck-radio-group [formControl]="control()" [minlength]="min()" aria-label="P">
      <cck-radio submitValue="a">A</cck-radio></cck-radio-group>`,
    value: 'a',
  },
};

/** A host with the template of one row, the length the value must have and the bound control as signals. */
const hostOf = (template: string) => {
  @Component({ imports, template })
  class Host {
    readonly min = signal(0);
    readonly control = signal(new FormControl<unknown>(null));
  }
  return Host;
};

describe('Directive validators after a [formControl] rebind', () => {
  it.each(Object.entries(places))(
    'validate again when `minlength` of the %s changes on the second control',
    async (_name, { template, value }) => {
      const { fixture } = await render(hostOf(template));
      await fixture.whenStable();
      const second = new FormControl<unknown>(value);
      fixture.componentInstance.control.set(second);
      await fixture.whenStable();
      expect(second.errors, 'off').toBeNull();
      fixture.componentInstance.min.set(5);
      await fixture.whenStable();
      expect(second.errors, 'on').toHaveProperty('minlength');
      fixture.componentInstance.min.set(0);
      await fixture.whenStable();
      expect(second.errors, 'off again').toBeNull();
    },
  );
});
