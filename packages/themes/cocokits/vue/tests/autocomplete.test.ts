// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/vue';
import { h, nextTick, ref, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutocompleteItem as BaseAutocompleteItem } from '@cocokits/vue/autocomplete';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { AutocompleteItem, AutocompleteRoot } from '../src/index';
import { autocompleteParts } from './autocomplete-parts';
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
const example = (props: Record<string, unknown> = {}): VNode =>
  h(AutocompleteRoot as Component, { defaultOpen: true, ...props }, () => autocompleteParts());
const input = (): HTMLElement => screen.getByRole('combobox');
/** The list: it mounts after the first render, as the open state of a default-open list needs the options. */
const content = (): Promise<HTMLElement> => screen.findByRole('listbox');

describe('theme autocomplete', () => {
  it('shares the base parts', () => {
    expect(AutocompleteItem).toBe(BaseAutocompleteItem);
  });

  it('renders the config default size on the input and no indicator', async () => {
    render(themed(() => example()));
    expect(input().getAttribute('data-size')).toBe('md');
    expect(input().classList.contains('cck-autocomplete__input')).toBe(true);
    expect((await content()).hasAttribute('data-indicator')).toBe(false);
  });

  it('moves size to data-size for every value, on the input only', async () => {
    for (const value of options.size.values) {
      const view = render(themed(() => example({ size: value })));
      expect(input().getAttribute('data-size')).toBe(value);
      expect(view.container.querySelectorAll('[data-size]')).toHaveLength(1);
      expect((await content()).hasAttribute('data-size')).toBe(false);
      view.unmount();
    }
  });

  it('moves indicator to data-indicator for every value, on the content only', async () => {
    for (const value of options.indicator.values) {
      const view = render(themed(() => example({ indicator: value })));
      expect((await content()).getAttribute('data-indicator')).toBe(value);
      expect(input().hasAttribute('data-indicator')).toBe(false);
      view.unmount();
    }
  });

  it('removes the attributes with null', async () => {
    render(themed(() => example({ size: null, indicator: null })));
    expect(input().hasAttribute('data-size')).toBe(false);
    expect((await content()).hasAttribute('data-indicator')).toBe(false);
  });

  it('lets a provider override win over the default, and the own prop over the override', async () => {
    const overrides = { autocomplete: { size: 'lg', indicator: 'none' } };
    render(themed(() => example(), overrides));
    expect(input().getAttribute('data-size')).toBe('lg');
    expect((await content()).getAttribute('data-indicator')).toBe('none');
    cleanup();
    render(themed(() => example({ size: 'sm', indicator: 'checkbox' }), overrides));
    expect(input().getAttribute('data-size')).toBe('sm');
    expect((await content()).getAttribute('data-indicator')).toBe('checkbox');
  });

  it('renders no theme attribute without a provider', async () => {
    render(example() as unknown as Component);
    expect(input().hasAttribute('data-size')).toBe(false);
    expect((await content()).hasAttribute('data-indicator')).toBe(false);
  });

  it('draws the theme icons: the selected mark of an option and the clear icon', async () => {
    const { container } = render(themed(() => example({ defaultValue: 'Apple' })));
    const clear = container.querySelector('.cck-autocomplete__clear');
    expect(clear?.querySelector('.cck-svg-icon')?.getAttribute('data-icon')).toBe('circle-xmark');
    const indicator = (await content()).querySelector(
      '.cck-autocomplete__option[data-selected] .cck-autocomplete__option-indicator',
    );
    expect(indicator?.querySelector('.cck-svg-icon')?.getAttribute('data-icon')).toBe('check');
  });

  it('keeps the base behaviour: the combobox, typing and the value of a bound model', async () => {
    const value = ref<string | null>(null);
    render(
      themed(() =>
        example({
          defaultOpen: false,
          modelValue: value.value,
          'onUpdate:modelValue': (next: string | null) => (value.value = next),
        }),
      ),
    );
    expect(input().getAttribute('aria-autocomplete')).toBe('list');
    await fireEvent.update(input(), 'Pe');
    await fireEvent.click(screen.getByRole('option', { name: 'Pear' }));
    expect(value.value).toBe('Pear');
    await nextTick();
    expect((input() as HTMLInputElement).value).toBe('Pear');
  });
});
