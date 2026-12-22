// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import {
  AutocompleteGroup,
  AutocompleteItem,
  AutocompleteItemText,
  AutocompleteLabel,
  AutocompleteOptionDescription,
  AutocompleteOptionLeading,
  AutocompleteSeparator,
} from '../index';
import { autocompleteRoot, autocompleteView, gone, input, mountView, option, stubOverlayBrowser } from './fixtures';

/** The open list sits outside any landmark, because a component test has no page around it. */
const WITHOUT_REGION = { rules: { region: { enabled: false } } };

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Autocomplete ARIA', () => {
  it('is a combobox with list autocomplete, closed, then open, then with a highlighted option', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView());
    const box = input();
    expect(box.getAttribute('aria-autocomplete')).toBe('list');
    expect(box.getAttribute('aria-haspopup')).toBe('listbox');
    expect(box.getAttribute('autocomplete')).toBe('off');
    expect(box.getAttribute('aria-expanded')).toBe('false');
    expect(box.hasAttribute('aria-controls')).toBe(false);
    expect(box.hasAttribute('aria-activedescendant')).toBe(false);
    expect(box.getAttribute('data-state')).toBe('closed');
    await user.click(box);
    const list = await screen.findByRole('listbox', { name: 'Fruit' });
    expect(box.getAttribute('aria-expanded')).toBe('true');
    expect(box.getAttribute('aria-controls')).toBe(list.id);
    expect(box.getAttribute('data-state')).toBe('open');
    expect(list.getAttribute('data-state')).toBe('open');
    expect(list.getAttribute('data-side')).toBe('bottom');
    expect(box.hasAttribute('aria-activedescendant')).toBe(false);
    await user.keyboard('{ArrowDown}');
    const highlighted = screen.getByRole('option', { name: 'Apple' });
    expect(box.getAttribute('aria-activedescendant')).toBe(highlighted.id);
    expect(highlighted.getAttribute('aria-selected')).toBe('false');
    expect(screen.getByRole('option', { name: 'Banana' }).getAttribute('aria-disabled')).toBe('true');
    await user.keyboard('{Enter}');
    await gone();
    await waitFor(() => {
      expect(box.hasAttribute('aria-controls')).toBe(false);
    });
    expect(box.hasAttribute('aria-activedescendant')).toBe(false);
  });

  it('marks the selected option and a multiple list', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView({ multiple: true, defaultValue: ['Cherry'] }));
    await user.click(input());
    const list = await screen.findByRole('listbox');
    expect(list.getAttribute('aria-multiselectable')).toBe('true');
    expect(screen.getByRole('option', { name: 'Cherry' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('option', { name: 'Cherry' }).hasAttribute('data-selected')).toBe(true);
  });

  it('describes an option by its description part and names a group by its label', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(
      autocompleteView(
        {},
        {
          items: () => [
            h(AutocompleteGroup, null, () => [
              h(AutocompleteLabel, null, () => 'Citrus'),
              h(AutocompleteItem as never, { value: 'Lemon' }, () => [
                h(AutocompleteOptionLeading, null, () => 'L'),
                h(AutocompleteItemText, null, () => 'Lemon'),
                h(AutocompleteOptionDescription, null, () => 'Sour'),
              ]),
            ]),
            h(AutocompleteSeparator),
            option('Pear'),
          ],
        },
      ),
    );
    await user.click(input());
    const group = await screen.findByRole('group', { name: 'Citrus' });
    const lemon = screen.getByRole('option', { name: /Lemon/ });
    expect(group.contains(lemon)).toBe(true);
    expect(lemon.getAttribute('aria-describedby')).toBe(
      document.querySelector('.cck-autocomplete__option-description')?.id,
    );
    expect(document.querySelector('.cck-autocomplete__option-leading')?.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.cck-autocomplete__separator')?.getAttribute('aria-hidden')).toBe('true');
    await user.keyboard('pe');
    await waitFor(() => {
      expect(group.hasAttribute('hidden')).toBe(true);
    });
  });

  it('names the list by its own aria-label, else by the input', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const named = mountView(autocompleteView({}, { content: { 'aria-label': 'Fruit suggestions' } }));
    await user.click(input());
    expect(await screen.findByRole('listbox', { name: 'Fruit suggestions' })).toBeTruthy();
    named.unmount();
    mountView(autocompleteView({}, { input: { 'aria-label': 'Fresh fruit' } }));
    await user.click(input());
    expect(await screen.findByRole('listbox', { name: 'Fresh fruit' })).toBeTruthy();
  });

  it('marks a required, invalid and disabled input only as the state says', () => {
    const required = mountView(autocompleteView({ required: true }));
    expect(input().getAttribute('aria-required')).toBe('true');
    expect(input().hasAttribute('required')).toBe(false);
    expect(input().hasAttribute('name')).toBe(false);
    required.unmount();
    const invalid = mountView(autocompleteView({ invalid: true }));
    expect(input().hasAttribute('aria-invalid')).toBe(false);
    invalid.unmount();
    const touched = mountView(autocompleteView({ invalid: true, touched: true }));
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(input().hasAttribute('data-invalid')).toBe(true);
    touched.unmount();
    mountView(autocompleteView({ disabled: true }));
    expect(input().hasAttribute('disabled')).toBe(true);
  });

  it('has no axe violations closed and open, inside a FormField', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(() =>
      h('main', [
        h(
          FormField,
          {},
          {
            label: () => h(Label, null, () => 'Fruit'),
            hint: () => h(Hint, null, () => 'Start typing'),
            default: () =>
              autocompleteRoot({ name: 'fruit', required: true }, { unnamed: true, clear: true, empty: false }),
          },
        ),
      ]),
    );
    expect((await axe(document.body)).violations).toEqual([]);
    await user.click(input());
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}');
    expect((await axe(document.body, WITHOUT_REGION)).violations).toEqual([]);
  });
});

describe('Autocomplete in a FormField', () => {
  const field =
    (rootProps: Record<string, unknown> = {}) =>
    () =>
      h('main', [
        h(
          FormField,
          {},
          {
            label: () => h(Label, null, () => 'Fruit'),
            hint: () => h(Hint, null, () => 'Start typing'),
            default: () => autocompleteRoot(rootProps, { unnamed: true }),
          },
        ),
      ]);

  it('is named by the Label, described by the hint, and its list is named by the Label too', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(field());
    const box = screen.getByRole('combobox', { name: 'Fruit', description: 'Start typing' });
    expect(document.querySelector('label')?.getAttribute('for')).toBe(box.id);
    await user.click(box);
    const list = await screen.findByRole('listbox', { name: 'Fruit' });
    expect(list.getAttribute('aria-labelledby')).toBe(document.querySelector('label')?.id);
  });

  it('is the control of the field: the state reaches the field', () => {
    mountView(() =>
      h(
        FormField,
        { required: true },
        { label: () => h(Label, null, () => 'Fruit'), default: () => autocompleteRoot({}, { unnamed: true }) },
      ),
    );
    expect(input().getAttribute('aria-required')).toBe('true');
  });

  it('warns in development about an option that holds a focusable element, and about a missing name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(
      autocompleteView(
        {},
        {
          unnamed: true,
          items: () => [h(AutocompleteItem as never, { value: 'Pear' }, () => h('a', { href: '#x' }, 'Pear'))],
        },
      ),
    );
    await user.click(input());
    await screen.findByRole('listbox');
    await waitFor(() => {
      expect(warn.mock.calls.some(([message]) => String(message).includes('interactive element'))).toBe(true);
      expect(warn.mock.calls.some(([message]) => String(message).includes('no accessible name'))).toBe(true);
    });
  });
});
