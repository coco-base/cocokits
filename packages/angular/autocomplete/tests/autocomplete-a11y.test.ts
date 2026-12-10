import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '../index';
import { activeName, input } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckAutocompleteImports],
  template: `
    <input [cckAutocomplete]="auto" aria-label="Dish" />
    <cck-autocomplete #auto="cckAutocomplete" [filter]="filter()">
      <cck-autocomplete-option-group label="Desserts">
        <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
      </cck-autocomplete-option-group>
      <cck-autocomplete-separator />
      <cck-autocomplete-option value="Pizza" disabled>
        <cck-autocomplete-option-leading>*</cck-autocomplete-option-leading>
        Pizza
        <cck-autocomplete-option-description>Cheesy</cck-autocomplete-option-description>
      </cck-autocomplete-option>
      @if (withEmpty()) {
        <cck-autocomplete-empty>No dish matches.</cck-autocomplete-empty>
      }
    </cck-autocomplete>
  `,
})
class Host {
  readonly withEmpty = signal(false);
  readonly filter = signal(true);
}

@Component({
  imports: [...CckAutocompleteImports],
  template: `
    <input [cckAutocomplete]="auto" aria-label="Dish" />
    <cck-autocomplete #auto="cckAutocomplete" [aria-label]="name">
      <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
    </cck-autocomplete>
  `,
})
class NamedList {
  readonly name = 'Dish list';
}

describe('Autocomplete: accessibility', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is a combobox with list autocomplete, closed then open', async () => {
    const user = userEvent.setup();
    await render(Host);
    expect(input().getAttribute('aria-autocomplete')).toBe('list');
    expect(input().getAttribute('aria-haspopup')).toBe('listbox');
    expect(input().getAttribute('autocomplete')).toBe('off');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().hasAttribute('aria-controls')).toBe(false);
    expect(input().hasAttribute('aria-activedescendant')).toBe(false);
    await user.click(input());
    const list = await screen.findByRole('listbox');
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(input().getAttribute('aria-controls')).toBe(list.id);
    expect(list.getAttribute('aria-label')).toBe('Dish');
    expect(input().getAttribute('data-state')).toBe('open');
    expect(list.getAttribute('data-state')).toBe('open');
  });

  it('names the highlighted option with aria-activedescendant and skips the disabled one', async () => {
    const user = userEvent.setup();
    await render(Host);
    await user.keyboard('{Tab}{ArrowDown}');
    await screen.findByRole('listbox');
    expect(activeName()).toBe('Cake');
    expect(screen.getByRole('option', { name: /Cake/ }).getAttribute('aria-selected')).toBe('false');
    await user.keyboard('{ArrowDown}');
    expect(activeName()).toBe('Cake');
    const pizza = screen.getByRole('option', { name: /Pizza/ });
    expect(pizza.getAttribute('aria-disabled')).toBe('true');
    expect(pizza.getAttribute('aria-describedby')).not.toBeNull();
    expect(document.getElementById(pizza.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Cheesy');
  });

  it('names a group by its label and hides it while none of its options is visible', async () => {
    const user = userEvent.setup();
    await render(Host);
    await user.type(input(), 'pi');
    const list = await screen.findByRole('listbox');
    const group = list.querySelector<HTMLElement>('[role=group]');
    expect(group?.hidden).toBe(true);
    expect(document.getElementById(group?.getAttribute('aria-labelledby') ?? '')?.textContent.trim()).toBe('Desserts');
  });

  it('hides the list and reports it closed while no option matches and there is no empty part', async () => {
    const user = userEvent.setup();
    await render(Host);
    await user.type(input(), 'xq');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('shows the empty message in a status while no option matches', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    fixture.componentInstance.withEmpty.set(true);
    await user.type(input(), 'xq');
    expect(input().getAttribute('aria-expanded')).toBe('true');
    const status = await screen.findByRole('status');
    expect(status.textContent.trim()).toBe('No dish matches.');
    await user.clear(input());
    await user.type(input(), 'ca');
    expect(screen.getByRole('status').textContent.trim()).toBe('');
  });

  it('shows every option while the filter is off', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    fixture.componentInstance.filter.set(false);
    await user.type(input(), 'xq');
    expect(screen.getAllByRole('option', { hidden: false }).length).toBeGreaterThan(0);
  });

  it('names the list with the aria-label of the panel when it has one', async () => {
    const user = userEvent.setup();
    await render(NamedList);
    await user.click(input());
    expect((await screen.findByRole('listbox')).getAttribute('aria-label')).toBe('Dish list');
  });

  it('disables and reads only the native input and never opens', async () => {
    const user = userEvent.setup();
    await render(
      `<input [cckAutocomplete]="auto" aria-label="Dish" [disabled]="disabled" [readonly]="readonly" />
       <cck-autocomplete #auto="cckAutocomplete"><cck-autocomplete-option value="a">a</cck-autocomplete-option></cck-autocomplete>`,
      { imports: [...CckAutocompleteImports], componentProperties: { disabled: false, readonly: true } },
    );
    expect(input().readOnly).toBe(true);
    expect(input().hasAttribute('data-readonly')).toBe(true);
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
