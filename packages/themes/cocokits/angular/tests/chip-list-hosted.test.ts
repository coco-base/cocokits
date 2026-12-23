import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckChipListImports } from '@cocokits/angular/chip-list';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { describe, expect, it } from 'vitest';
import { CckAutocompleteTheme, CckChipListTheme, CckFormFieldTheme } from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [
    CckFormFieldImports,
    CckFormFieldTheme,
    CckLabelImports,
    CckChipListImports,
    CckChipListTheme,
    CckAutocompleteImports,
  ],
  template: `
    <cck-form-field size="lg">
      <label cckLabel>Fruits</label>
      <cck-chip-list
        touched
        [cckAutocomplete]="auto"
        [disabled]="state() === 'disabled'"
        [readonly]="state() === 'read-only'"
        [required]="state() === 'required'"
        [invalid]="state() === 'invalid'"
      />
    </cck-form-field>
    <cck-autocomplete #auto="cckAutocomplete">
      <cck-autocomplete-option value="Apple">Apple</cck-autocomplete-option>
    </cck-autocomplete>
  `,
})
class Hosted {
  readonly state = signal('enabled');
}

@Component({
  imports: [CckAutocompleteImports, CckAutocompleteTheme],
  template: `
    <input [cckAutocomplete]="auto" aria-label="Fruit" />
    <cck-autocomplete #auto="cckAutocomplete">
      <cck-autocomplete-option value="Apple">Apple</cck-autocomplete-option>
    </cck-autocomplete>
  `,
})
class Standalone {
  readonly ready = true;
}

const dataNames = (): string[] =>
  screen
    .getByRole('combobox')
    .getAttributeNames()
    .filter((name) => name.startsWith('data-'))
    .sort();

describe('themed Chip list that hosts an Autocomplete', () => {
  it.each(['enabled', 'disabled', 'read-only', 'required', 'invalid'])(
    'gives the text box data-state and data-multiple only: %s',
    async (state) => {
      const { fixture } = await render(Hosted, { providers });
      fixture.componentInstance.state.set(state);
      await fixture.whenStable();
      expect(dataNames()).toEqual(['data-multiple', 'data-state']);
    },
  );

  it('keeps data-size on a standalone Autocomplete input', async () => {
    await render(Standalone, { providers });
    expect(screen.getByRole('combobox').getAttribute('data-size')).toBe('md');
  });
});
