import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '../index';
import { activeName, gone, input, visibleOptions } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

const { classes } = autocompleteAnatomy;

@Component({
  imports: [...CckAutocompleteImports],
  template: `
    <input [cckAutocomplete]="auto" aria-label="Dish" [(value)]="value" [(inputValue)]="text" />
    <cck-autocomplete #auto="cckAutocomplete" (optionSelected)="picked.push($event.option.value())">
      <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
      <cck-autocomplete-option value="Pizza" disabled>Pizza</cck-autocomplete-option>
      <cck-autocomplete-option value="Burger">Burger</cck-autocomplete-option>
      <cck-autocomplete-option value="Steak">Steak</cck-autocomplete-option>
    </cck-autocomplete>
    <button id="after">After</button>
  `,
})
class Host {
  readonly value = signal<string | null | undefined>(undefined);
  readonly text = signal('');
  readonly picked: unknown[] = [];
}

describe('Autocomplete', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the input with the anatomy class, role and no list while closed', async () => {
    await render(Host);
    expect(input().className).toBe(classes.input);
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().getAttribute('aria-controls')).toBeNull();
    expect(input().getAttribute('data-state')).toBe('closed');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('opens on a press, shows every option and closes when an option is chosen', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    await user.click(input());
    expect(await screen.findByRole('listbox')).toBeTruthy();
    expect(visibleOptions()).toEqual(['Cake', 'Pizza', 'Burger', 'Steak']);
    await user.click(screen.getByRole('option', { name: 'Burger' }));
    await gone();
    expect(fixture.componentInstance.value()).toBe('Burger');
    expect(input().value).toBe('Burger');
    expect(fixture.componentInstance.picked).toEqual(['Burger']);
  });

  it('filters while typing and chooses the highlighted option with Enter', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    await user.type(input(), 'ca');
    await screen.findByRole('listbox');
    expect(visibleOptions()).toEqual(['Cake']);
    await user.keyboard('{ArrowDown}');
    expect(activeName()).toBe('Cake');
    await user.keyboard('{Enter}');
    await gone();
    expect(fixture.componentInstance.value()).toBe('Cake');
    expect(fixture.componentInstance.text()).toBe('Cake');
  });
});
