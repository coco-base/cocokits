import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  CckAutocompleteContentTheme,
  CckAutocompleteTheme,
  type CckAutocompleteIndicator,
  type CckAutocompleteSize,
} from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckAutocompleteImports, CckAutocompleteTheme, CckAutocompleteContentTheme],
  template: `
    <input [cckAutocomplete]="auto" aria-label="Fruit" [size]="size()" />
    <button [cckAutocompleteClearFor]="auto"></button>
    <cck-autocomplete #auto="cckAutocomplete" [indicator]="indicator()">
      <cck-autocomplete-option value="Apple">Apple</cck-autocomplete-option>
      <cck-autocomplete-option value="Pear">Pear</cck-autocomplete-option>
    </cck-autocomplete>
  `,
})
class Host {
  readonly size = signal<CckAutocompleteSize | null | undefined>(undefined);
  readonly indicator = signal<CckAutocompleteIndicator | null | undefined>(undefined);
}

@Component({
  imports: [CckAutocompleteImports, CckAutocompleteTheme, CckAutocompleteContentTheme],
  template: `
    <input [cckAutocomplete]="auto" aria-label="Fruit" size="sm" />
    <cck-autocomplete #auto="cckAutocomplete" indicator="checkbox">
      <cck-autocomplete-option [value]="fruit">Apple</cck-autocomplete-option>
    </cck-autocomplete>
  `,
})
class Fixed {
  protected readonly fruit = 'Apple';
}

const themed = { providers };
const options = cocokitsThemeConfig.components.autocomplete;
const input = (): HTMLElement => screen.getByRole('combobox');
const open = async (): Promise<HTMLElement> => {
  await userEvent.setup().click(input());
  return screen.findByRole('listbox');
};

describe('theme directives on the autocomplete', () => {
  beforeEach(() => {
    // jsdom has no Popover API and no scrollIntoView, which the open list uses.
    HTMLElement.prototype.showPopover = function (this: HTMLElement) {
      this.style.display = 'block';
    };
    HTMLElement.prototype.hidePopover = () => undefined;
    Element.prototype.scrollIntoView = () => undefined;
  });

  it('renders the config default size on the input and no indicator on the list', async () => {
    await render(Host, themed);
    expect(input().getAttribute('data-size')).toBe('md');
    expect((await open()).hasAttribute('data-indicator')).toBe(false);
  });

  it('renders data-size for every value, on the input only', async () => {
    const { container, fixture } = await render(Host, themed);
    for (const value of options.size.values) {
      fixture.componentInstance.size.set(value);
      await fixture.whenStable();
      expect(input().getAttribute('data-size')).toBe(value);
      expect(container.querySelectorAll('[data-size]')).toHaveLength(1);
    }
  });

  it('renders data-indicator for every value, on the list only', async () => {
    const { fixture } = await render(Host, themed);
    const list = await open();
    for (const value of options.indicator.values) {
      fixture.componentInstance.indicator.set(value);
      await fixture.whenStable();
      expect(list.getAttribute('data-indicator')).toBe(value);
      expect(input().hasAttribute('data-indicator')).toBe(false);
    }
  });

  it('removes the attributes with null and restores the default with undefined', async () => {
    const { fixture } = await render(Host, themed);
    fixture.componentInstance.size.set(null);
    fixture.componentInstance.indicator.set(null);
    await fixture.whenStable();
    expect(input().hasAttribute('data-size')).toBe(false);
    expect((await open()).hasAttribute('data-indicator')).toBe(false);
    fixture.componentInstance.size.set(undefined);
    await fixture.whenStable();
    expect(input().getAttribute('data-size')).toBe('md');
  });

  const overrides = {
    providers: [provideCckTheme(cocokitsThemeConfig, { autocomplete: { size: 'lg', indicator: 'none' } })],
  };

  it('lets a provider override win over the config default', async () => {
    await render(Host, overrides);
    expect(input().getAttribute('data-size')).toBe('lg');
    expect((await open()).getAttribute('data-indicator')).toBe('none');
  });

  it('lets the own input win over a provider override', async () => {
    await render(Fixed, overrides);
    expect(input().getAttribute('data-size')).toBe('sm');
    expect((await open()).getAttribute('data-indicator')).toBe('checkbox');
  });

  it('draws the theme icons: the clear icon and the check of the selected option', async () => {
    const { container } = await render(Host, themed);
    const clear = container.querySelector('.cck-autocomplete__clear');
    expect(clear?.querySelector('.cck-svg-icon')?.getAttribute('data-icon')).toBe('circle-xmark');
    await userEvent.setup().click(input());
    await userEvent.setup().click(await screen.findByRole('option', { name: 'Pear' }));
    await userEvent.setup().click(input());
    const selected = (await screen.findAllByRole('option')).find((option) => option.hasAttribute('data-selected'));
    const mark = selected?.querySelector('.cck-autocomplete__option-indicator .cck-svg-icon');
    expect(mark?.getAttribute('data-icon')).toBe('check');
  });

  it('keeps the base behaviour under the theme: the combobox and typing', async () => {
    await render(Host, themed);
    expect(input().getAttribute('aria-autocomplete')).toBe('list');
    expect(input().hasAttribute('indicator')).toBe(false);
    const user = userEvent.setup();
    await user.type(input(), 'Pe');
    expect(screen.getAllByRole('option').filter((option) => !option.hasAttribute('hidden'))).toHaveLength(1);
  });

  it('renders no theme data-* without a theme provider', async () => {
    await render(Host);
    expect(input().hasAttribute('data-size')).toBe(false);
    expect((await open()).hasAttribute('data-indicator')).toBe(false);
  });
});
