import { Component, signal, viewChild } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports, CckAutocompleteTrigger } from '../index';
import { gone, input } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckAutocompleteImports],
  template: `
    <fieldset [disabled]="lock() === 'fieldset'">
      <input
        [cckAutocomplete]="panel"
        aria-label="Dish"
        [value]="value()"
        [disabled]="lock() === 'disabled'"
        [readonly]="lock() === 'readonly'"
        (valueChange)="log.push('value')"
        (inputValueChange)="log.push('text')"
      />
    </fieldset>
    <cck-autocomplete
      #panel
      [multiple]="multiple()"
      [requireSelection]="requireSelection()"
      (closed)="log.push('closed')"
      (optionSelected)="log.push('option')"
    >
      <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
      <cck-autocomplete-option value="Pizza">Pizza</cck-autocomplete-option>
    </cck-autocomplete>
    <button type="button">Outside</button>
  `,
})
class Host {
  readonly lock = signal('');
  readonly multiple = signal(false);
  readonly requireSelection = signal(false);
  readonly value = signal<string | string[] | null>(null);
  readonly trigger = viewChild.required(CckAutocompleteTrigger);
  readonly log: string[] = [];
}

const cases = ['disabled', 'readonly', 'fieldset'].flatMap((lock) =>
  [false, true].flatMap((multiple) =>
    [false, true].flatMap((requireSelection) =>
      // `Cake` names an option, which a leave of the user would take over.
      ['Cake', 'Ca'].map((text) => ({ lock, multiple, requireSelection, text })),
    ),
  ),
);

describe('Autocomplete text and value when a lock closes the list', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(cases)(
    '$lock keeps them, also after the blur: multiple $multiple, requireSelection $requireSelection, "$text"',
    async ({ lock, multiple, requireSelection, text }) => {
      const { fixture } = await render(Host);
      const host = fixture.componentInstance;
      host.multiple.set(multiple);
      host.requireSelection.set(requireSelection);
      host.value.set(multiple ? ['Pizza'] : 'Pizza');
      await fixture.whenStable();
      const user = userEvent.setup();
      await user.click(input());
      await user.clear(input());
      await user.keyboard(text);
      await user.keyboard('{ArrowDown}');
      await screen.findByRole('listbox');
      const value: unknown = host.trigger().value();
      host.log.length = 0;

      host.lock.set(lock);
      await gone();
      await fixture.whenStable();
      expect(host.log).toEqual(['closed']);
      expect(input().value).toBe(text);

      // jsdom keeps the focus on a disabled input, so the blur of the lock comes from here.
      screen.getByRole('button', { name: 'Outside' }).focus();
      await fixture.whenStable();
      expect(host.log).toEqual(['closed']);
      expect(input().value).toBe(text);

      host.lock.set('');
      await fixture.whenStable();
      expect(screen.queryByRole('listbox')).toBeNull();
      await user.click(input());
      await screen.findByRole('listbox');
      expect(host.trigger().value()).toEqual(value);
      expect(input().value).toBe(text);
      expect(host.log).toEqual(['closed']);
    },
  );
});
