import { Component, signal, viewChild } from '@angular/core';
import { FormField, disabled, form, required } from '@angular/forms/signals';
import { provideCckTheme } from '@cocokits/angular-core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { defineThemeConfig } from '@cocokits/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports, CckAutocompleteTrigger, type CckAutocompleteSelectedEvent } from '../index';
import { gone, input } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

const imports = [...CckAutocompleteImports, FormField];
const options = `<cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
  <cck-autocomplete-option value="Pizza">Pizza</cck-autocomplete-option>`;

interface Dish {
  readonly id: number;
  readonly name: string;
}

@Component({
  imports,
  template: `
    <input [cckAutocomplete]="auto" aria-label="Dish" [(value)]="value" />
    <cck-autocomplete
      #auto="cckAutocomplete"
      [displayWith]="name"
      [compareWith]="same"
      (optionSelected)="picked.push($event)"
    >
      @for (dish of dishes; track dish.id) {
        <cck-autocomplete-option [value]="dish">{{ dish.name }}</cck-autocomplete-option>
      }
    </cck-autocomplete>
  `,
})
class ObjectHost {
  readonly dishes: readonly Dish[] = [
    { id: 1, name: 'Cake' },
    { id: 2, name: 'Pizza' },
  ];
  readonly value = signal<Dish | null>({ id: 2, name: 'Pizza' });
  readonly picked: CckAutocompleteSelectedEvent<Dish>[] = [];
  readonly name = (dish: Dish): string => dish.name;
  readonly same = (a: Dish, b: Dish): boolean => a.id === b.id;
}

@Component({
  imports,
  template: `
    <input [cckAutocomplete]="auto" aria-label="Dish" />
    <cck-autocomplete #auto="cckAutocomplete">${options}</cck-autocomplete>
  `,
})
class OpenHost {
  readonly trigger = viewChild.required(CckAutocompleteTrigger);
}

describe('Autocomplete features', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the label of an object value, chooses by equality and reports the option', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(ObjectHost);
    expect(input().value).toBe('Pizza');
    await user.click(input());
    const selected = await screen.findByRole('option', { name: /Pizza/ });
    expect(selected.getAttribute('aria-selected')).toBe('true');
    await user.click(screen.getByRole('option', { name: /Cake/ }));
    await gone();
    expect(fixture.componentInstance.value()).toEqual({ id: 1, name: 'Cake' });
    expect(input().value).toBe('Cake');
    expect(fixture.componentInstance.picked).toHaveLength(1);
    expect(fixture.componentInstance.picked[0]?.option.value()).toEqual({ id: 1, name: 'Cake' });
    expect(fixture.componentInstance.picked[0]?.source).toBeDefined();
  });

  it('opens and closes from code and reports panelOpen', async () => {
    const { fixture } = await render(OpenHost);
    const { trigger } = fixture.componentInstance;
    expect(trigger().panelOpen()).toBe(false);
    trigger().openPanel();
    await fixture.whenStable();
    expect(trigger().panelOpen()).toBe(true);
    expect(await screen.findByRole('listbox')).toBeTruthy();
    trigger().closePanel();
    await gone();
    expect(trigger().panelOpen()).toBe(false);
  });

  it('highlights the selected option when ArrowUp or ArrowDown opens the list', async () => {
    const user = userEvent.setup();
    await render(
      `<input [cckAutocomplete]="auto" aria-label="Dish" value="Pizza" />
      <cck-autocomplete #auto="cckAutocomplete">${options}</cck-autocomplete>`,
      { imports },
    );
    input().focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    const active = document.getElementById(input().getAttribute('aria-activedescendant') ?? '');
    expect(active?.textContent.trim()).toBe('Pizza');
    expect(active?.getAttribute('data-highlighted')).toBe('');
  });

  it('opens without a highlight with Alt+ArrowDown', async () => {
    const user = userEvent.setup();
    await render(OpenHost);
    input().focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await screen.findByRole('listbox');
    expect(input().hasAttribute('aria-activedescendant')).toBe(false);
  });

  it('takes the typed text as the value when requireSelection is off', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(
      `<input [cckAutocomplete]="auto" aria-label="Mail" [(value)]="value" />
       <cck-autocomplete #auto="cckAutocomplete" [requireSelection]="false">${options}</cck-autocomplete>`,
      { imports, componentProperties: { value: null as string | null } },
    );
    await user.type(input(), 'me@x');
    expect((fixture.componentInstance as unknown as { value: string }).value).toBe('me@x');
  });

  it('works with a Signal Forms field: value, required and disabled', async () => {
    const user = userEvent.setup();
    @Component({
      imports,
      template: `
        <input [cckAutocomplete]="auto" aria-label="Dish" [formField]="f.dish" />
        <cck-autocomplete #auto="cckAutocomplete">${options}</cck-autocomplete>
      `,
    })
    class SignalForm {
      readonly state = signal<{ dish: string | null }>({ dish: 'Cake' });
      readonly f = form(this.state, (path) => {
        required(path.dish);
        disabled(path.dish, { when: () => this.off() });
      });
      readonly off = signal(false);
    }
    const { fixture } = await render(SignalForm);
    expect(input().value).toBe('Cake');
    expect(input().getAttribute('aria-required')).toBe('true');
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Pizza' }));
    expect(fixture.componentInstance.state().dish).toBe('Pizza');
    fixture.componentInstance.off.set(true);
    await fixture.whenStable();
    expect(input().disabled).toBe(true);
  });

  it('puts the theme attributes on the input and the portaled parts', async () => {
    const user = userEvent.setup();
    const parts = ['input', 'content', 'option', 'optionIndicator', 'optionContent'] as const;
    const themeConfig = defineThemeConfig({
      name: 'test',
      components: {
        [autocompleteAnatomy.block]: {
          probe: { attrName: 'probe', values: ['on'], default: 'on', partNames: [...parts] },
        },
      },
    });
    await render(
      `<input [cckAutocomplete]="auto" aria-label="Dish" />
       <cck-autocomplete #auto="cckAutocomplete">${options}</cck-autocomplete>`,
      { imports, providers: [provideCckTheme(themeConfig)] },
    );
    await user.click(input());
    await screen.findByRole('listbox');
    for (const part of parts) {
      const element = document.querySelector(`.${autocompleteAnatomy.classes[part]}`);
      expect(element, part).not.toBeNull();
      expect(element?.getAttribute('data-probe'), part).toBe('on');
    }
  });

  it('warns about an input without an accessible name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(
      `<input [cckAutocomplete]="auto" />
       <cck-autocomplete #auto="cckAutocomplete">${options}</cck-autocomplete>`,
      { imports },
    );
    await vi.waitFor(() => {
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
    });
  });

  it('throws a clear error for an option outside a panel', async () => {
    await expect(render(`<cck-autocomplete-option value="a">a</cck-autocomplete-option>`, { imports })).rejects.toThrow(
      'must be placed inside a <cck-autocomplete>',
    );
  });
});
