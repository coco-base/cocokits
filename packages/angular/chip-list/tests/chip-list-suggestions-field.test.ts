import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckHintImports } from '@cocokits/angular/hint';
import { CckLabelImports } from '@cocokits/angular/label';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { chipListAnatomy } from '@cocokits/machines/chip-list';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubOverlayApis } from '../../tests/overlay-stubs';
import { CckChipListImports, type ChipListChangeDetails } from '../index';
import { must } from './fixtures';

const imports = [
  ...CckChipListImports,
  ...CckAutocompleteImports,
  ...CckFormFieldImports,
  ...CckLabelImports,
  ...CckHintImports,
];
const box = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox');

@Component({
  imports,
  template: `
    <form>
      <cck-form-field>
        <label cckLabel>Fruits</label>
        <cck-chip-list
          name="tags"
          [(value)]="value"
          [cckAutocomplete]="auto"
          [disabled]="disabled()"
          [readonly]="readonly()"
          [required]="required()"
          [invalid]="invalid()"
          (valueChangeDetails)="seen.push($event)"
        />
        <cck-hint>Pick or type.</cck-hint>
      </cck-form-field>
      <cck-autocomplete #auto="cckAutocomplete">
        <cck-autocomplete-option value="Apple">Apple</cck-autocomplete-option>
        <cck-autocomplete-option value="Banana">Banana</cck-autocomplete-option>
      </cck-autocomplete>
      <button type="reset">Reset</button>
    </form>
  `,
})
class Host {
  readonly value = signal<string[]>(['Cherry']);
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly required = signal(false);
  readonly invalid = signal(false);
  readonly seen: ChipListChangeDetails[] = [];
}

describe('Chip list with suggestions in a field', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('names the text box and the listbox with the label, describes it with the hint, and warns about nothing (20)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    await render(Host);
    await user.click(box());
    await user.keyboard('{ArrowDown}');
    const label = must(document.querySelector('label'));
    const hint = must(document.querySelector('cck-hint'));
    expect(screen.getByRole('combobox', { name: 'Fruits' })).toBe(box());
    expect(label.getAttribute('for')).toBe(box().id);
    expect(box().getAttribute('aria-describedby')?.split(' ')).toContain(hint.id);
    expect(screen.getByRole('listbox').getAttribute('aria-labelledby')).toBe(label.id);
    await new Promise((resolve) => setTimeout(resolve));
    expect(warn).not.toHaveBeenCalled();
  });

  it('carries only data-state and data-multiple of the Autocomplete, in every state (30)', async () => {
    const { fixture } = await render(Host);
    const dataNames = (): string[] =>
      box()
        .getAttributeNames()
        .filter((name) => name.startsWith('data-'));
    expect(dataNames().sort()).toEqual(['data-multiple', 'data-state']);
    const host = fixture.componentInstance;
    host.required.set(true);
    host.invalid.set(true);
    host.readonly.set(true);
    await fixture.whenStable();
    expect(dataNames().sort()).toEqual(['data-multiple', 'data-state']);
    host.readonly.set(false);
    host.disabled.set(true);
    await fixture.whenStable();
    expect(dataNames().sort()).toEqual(['data-multiple', 'data-state']);
    expect(box().getAttribute('data-multiple')).toBe('');
  });

  it('is the only control of the field and keeps the facts of the list on the text box', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.required.set(true);
    await fixture.whenStable();
    expect(box().getAttribute('aria-required')).toBe('true');
    expect(box().getAttribute('role')).toBe('combobox');
    expect(box().getAttribute('aria-autocomplete')).toBe('list');
    expect(box().getAttribute('autocomplete')).toBe('off');
    expect(box().classList.contains(chipListAnatomy.classes.input)).toBe(true);
    expect(box().classList.contains(autocompleteAnatomy.classes.input)).toBe(true);
    expect(box().hasAttribute('name')).toBe(false);
  });

  it('sends the chosen and the typed values with the name, and resets to the mount value (22)', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    const form = must(document.querySelector('form'));
    await user.click(box());
    await user.keyboard('{ArrowDown}{Enter}');
    await user.keyboard('{ArrowDown}{Enter}');
    await user.keyboard('kiwi{Enter}');
    expect(host.value()).toEqual(['Cherry', 'Apple', 'Banana', 'kiwi']);
    expect(new FormData(form).getAll('tags')).toEqual(['Cherry', 'Apple', 'Banana', 'kiwi']);
    expect(document.querySelector('cck-autocomplete')?.querySelector('input')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(host.value()).toEqual(['Cherry']);
    expect(host.seen.at(-1)?.reason).toBe('form-reset');
    expect(box().getAttribute('aria-expanded')).toBe('false');
  });
});
