// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Autocomplete as BaseAutocomplete } from '@cocokits/react/autocomplete';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Autocomplete, type AutocompleteRootProps } from '../src/index';
import { themed } from './helpers';

beforeEach(() => {
  // jsdom has no top layer: the stub shows the popover the list is portaled into.
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const options = cocokitsThemeConfig.components.autocomplete;
const example = (props: Partial<AutocompleteRootProps> = {}): ReactElement => (
  <Autocomplete.Root {...props}>
    <Autocomplete.Input aria-label="Fruit" />
    <Autocomplete.Clear />
    <Autocomplete.Content>
      <Autocomplete.Item value="Apple">
        <Autocomplete.ItemIndicator />
        <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
      </Autocomplete.Item>
      <Autocomplete.Item value="Pear">
        <Autocomplete.ItemIndicator />
        <Autocomplete.ItemText>Pear</Autocomplete.ItemText>
      </Autocomplete.Item>
    </Autocomplete.Content>
  </Autocomplete.Root>
);
const input = (): HTMLElement => screen.getByRole('combobox');
const content = (): HTMLElement => screen.getByRole('listbox');

describe('theme autocomplete', () => {
  it('has a displayName on the themed root and shares the base parts', () => {
    expect(Autocomplete.Root.displayName).toBe('Autocomplete.Root');
    expect(Object.keys(Autocomplete).sort()).toEqual(Object.keys(BaseAutocomplete).sort());
    for (const part of Object.keys(BaseAutocomplete).filter((name) => name !== 'Root') as Exclude<
      keyof typeof BaseAutocomplete,
      'Root'
    >[]) {
      expect(Autocomplete[part]).toBe(BaseAutocomplete[part]);
    }
  });

  it('renders the config default size on the input and no indicator', () => {
    render(themed(example({ defaultOpen: true })));
    expect(input().getAttribute('data-size')).toBe('md');
    expect(input().classList.contains('cck-autocomplete__input')).toBe(true);
    expect(content().hasAttribute('data-indicator')).toBe(false);
  });

  it('moves size to data-size for every value, on the input only', () => {
    for (const value of options.size.values) {
      const { container, unmount } = render(themed(example({ size: value, defaultOpen: true })));
      expect(input().getAttribute('data-size')).toBe(value);
      expect(container.querySelectorAll('[data-size]')).toHaveLength(1);
      expect(content().hasAttribute('data-size')).toBe(false);
      unmount();
    }
  });

  it('moves indicator to data-indicator for every value, on the content only', () => {
    for (const value of options.indicator.values) {
      const { unmount } = render(themed(example({ indicator: value, defaultOpen: true })));
      expect(content().getAttribute('data-indicator')).toBe(value);
      expect(input().hasAttribute('data-indicator')).toBe(false);
      unmount();
    }
  });

  it('removes the attributes with null', () => {
    render(themed(example({ size: null, indicator: null, defaultOpen: true })));
    expect(input().hasAttribute('data-size')).toBe(false);
    expect(content().hasAttribute('data-indicator')).toBe(false);
  });

  it('lets a provider override win over the default, and the own prop over the override', () => {
    const overrides = { autocomplete: { size: 'lg', indicator: 'none' } } as const;
    const first = render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={overrides}>
        {example({ defaultOpen: true })}
      </ThemeProvider>,
    );
    expect(input().getAttribute('data-size')).toBe('lg');
    expect(content().getAttribute('data-indicator')).toBe('none');
    first.unmount();
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={overrides}>
        {example({ size: 'sm', indicator: 'checkbox', defaultOpen: true })}
      </ThemeProvider>,
    );
    expect(input().getAttribute('data-size')).toBe('sm');
    expect(content().getAttribute('data-indicator')).toBe('checkbox');
  });

  it('renders no theme attribute without a provider', () => {
    render(example({ defaultOpen: true }));
    expect(input().hasAttribute('data-size')).toBe(false);
    expect(content().hasAttribute('data-indicator')).toBe(false);
  });

  it('draws the theme icons: the selected mark of an option and the clear icon', () => {
    const { container } = render(themed(example({ defaultValue: 'Apple', defaultOpen: true })));
    const clear = container.querySelector('.cck-autocomplete__clear');
    expect(clear?.querySelector('.cck-svg-icon')?.getAttribute('data-icon')).toBe('circle-xmark');
    const indicator = content().querySelector(
      '.cck-autocomplete__option[data-selected] .cck-autocomplete__option-indicator',
    );
    expect(indicator?.querySelector('.cck-svg-icon')?.getAttribute('data-icon')).toBe('check');
  });

  it('keeps the base behaviour: the combobox, typing, and a typed value', () => {
    const onValueChange = vi.fn();
    render(themed(example({ onValueChange })));
    expect(input().getAttribute('aria-autocomplete')).toBe('list');
    fireEvent.change(input(), { target: { value: 'Pe' } });
    expect(screen.getAllByRole('option').filter((option) => !option.hasAttribute('hidden'))).toHaveLength(1);
    fireEvent.click(screen.getByRole('option', { name: 'Pear' }));
    expect(onValueChange).toHaveBeenCalledWith('Pear', expect.anything());
  });
});
