import { Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { autocompleteAnatomy, autocompleteMeta } from '@cocokits/machines/autocomplete';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '../index';
import { activeName, input, must } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckAutocompleteImports],
  template: `
    <input [cckAutocomplete]="auto" aria-label="Dish" />
    <button [cckAutocompleteClearFor]="auto" aria-label="Clear"></button>
    <cck-autocomplete #auto="cckAutocomplete">
      <cck-autocomplete-option-group>
        <ng-template cckAutocompleteOptionGroupLabel><b>Sweet things</b></ng-template>
        <cck-autocomplete-option value="Cake">
          <cck-autocomplete-option-leading>*</cck-autocomplete-option-leading>
          Cake
          <cck-autocomplete-option-description>Sugary</cck-autocomplete-option-description>
        </cck-autocomplete-option>
      </cck-autocomplete-option-group>
      <cck-autocomplete-separator />
      <cck-autocomplete-option value="Pizza" disabled>Pizza</cck-autocomplete-option>
      <cck-autocomplete-option value="Burger">Burger</cck-autocomplete-option>
      <cck-autocomplete-empty>No dishes</cck-autocomplete-empty>
    </cck-autocomplete>
  `,
})
class Host {
  readonly label = 'Dish';
}

const { classes } = autocompleteAnatomy;

/** The rendered elements of a part, found by its anatomy class anywhere in the document. */
const partsOf = (part: string): Element[] => [
  ...document.querySelectorAll(`.${(classes as Record<string, string>)[part] ?? ''}`),
];

describe('Autocomplete: rendered parts', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('highlights an enabled option on a pointer move, and not a disabled one', async () => {
    const user = userEvent.setup();
    await render(Host);
    await user.click(input());
    const burger = await screen.findByRole('option', { name: 'Burger' });
    await user.hover(burger);
    expect(burger.hasAttribute('data-highlighted')).toBe(true);
    expect(input().getAttribute('aria-activedescendant')).toBe(burger.id);
    await user.hover(screen.getByRole('option', { name: 'Pizza' }));
    expect(activeName()).toBe('Burger');
  });

  it('shows the group label template as the label and names the group with it', async () => {
    const user = userEvent.setup();
    await render(Host);
    await user.click(input());
    const group = (await screen.findByRole('listbox')).querySelector<HTMLElement>('[role=group]');
    const label = document.getElementById(must(group).getAttribute('aria-labelledby') ?? '');
    expect(label?.textContent.trim()).toBe('Sweet things');
    expect(label?.querySelector('b')).not.toBeNull();
  });

  it('sets data-side and data-align on the content to the values of the meta while open', async () => {
    const user = userEvent.setup();
    await render(Host);
    await user.click(input());
    const list = await screen.findByRole('listbox');
    const details = must(autocompleteMeta.dataAttrDetails);
    expect(list.getAttribute('data-side')).toBe(details['data-side'].default);
    expect(list.getAttribute('data-align')).toBe(details['data-align'].default);
    expect(details['data-side'].values).toContain(list.getAttribute('data-side'));
  });

  it('puts only the data attributes of the meta on the parts', async () => {
    const user = userEvent.setup();
    await render(Host);
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    const declared: Readonly<Record<string, readonly string[]>> = autocompleteMeta.dataAttrs;
    const found: string[] = [];
    for (const [part, allowed] of Object.entries(declared)) {
      const elements = partsOf(part);
      if (elements.length > 0) found.push(part);
      for (const element of elements) {
        const names = element.getAttributeNames().filter((name) => name.startsWith('data-'));
        expect(
          names.filter((name) => !allowed.includes(name)),
          part,
        ).toEqual([]);
      }
    }
    expect(found).toEqual(
      expect.arrayContaining(['input', 'clear', 'content', 'option', 'optionGroup', 'separator', 'empty']),
    );
  });

  it('renders the default element of every part of the meta', async () => {
    const user = userEvent.setup();
    await render(Host);
    await user.click(input());
    await screen.findByRole('listbox');
    const defaults = new Map(Object.entries(must(autocompleteMeta.defaultElements)));
    const rendered = new Map(
      [...defaults.keys()].map((part) => [part, partsOf(part).map((el) => el.tagName.toLowerCase())]),
    );
    expect(rendered.get('input')).toEqual([defaults.get('input')]);
    expect(rendered.get('clear')).toEqual([defaults.get('clear')]);
    expect(rendered.get('content')).toEqual([defaults.get('content')]);
    expect(rendered.get('optionGroupLabel')).toEqual([defaults.get('optionGroupLabel')]);
    for (const part of ['optionContent', 'optionIndicator']) {
      expect(new Set(rendered.get(part)), part).toEqual(new Set([defaults.get(part)]));
    }
    // The option, group, separator, empty, leading and description parts own their element: the host tag stands in
    // for the default one.
    const ownElement = {
      option: 'cck-autocomplete-option',
      optionGroup: 'cck-autocomplete-option-group',
      separator: 'cck-autocomplete-separator',
      empty: 'cck-autocomplete-empty',
      optionLeading: 'cck-autocomplete-option-leading',
      optionDescription: 'cck-autocomplete-option-description',
    };
    for (const [part, tag] of Object.entries(ownElement)) {
      expect(new Set(rendered.get(part)), part).toEqual(new Set([tag]));
    }
  });
});
