// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { autocompleteAnatomy, autocompleteMeta } from '@cocokits/machines/autocomplete';
import { undeclaredData } from '../../internal/tests/declared-data';
import {
  AutocompleteGroup,
  AutocompleteItem,
  AutocompleteItemText,
  AutocompleteLabel,
  AutocompleteOptionDescription,
  AutocompleteOptionLeading,
} from '../index';
import { autocompleteView, input, mountView, option, settle, stubOverlayBrowser } from './fixtures';

const { classes } = autocompleteAnatomy;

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

describe('Autocomplete rendered contract', () => {
  it('renders the input and the clear part next to each other, and no element for the root', () => {
    const { container } = mountView(autocompleteView({}, { clear: true }));
    expect(input().classList.contains(classes.input)).toBe(true);
    expect(input().tagName).toBe('INPUT');
    expect(input().closest(`.${classes.root}`)).toBeNull();
    expect(container.querySelector(`.${classes.clear}`)?.tagName).toBe('BUTTON');
    expect(container.querySelector(`.${classes.clear}`)?.getAttribute('type')).toBe('button');
    expect(container.querySelector(`.${classes.clear}`)?.getAttribute('tabindex')).toBe('-1');
    expect(container.querySelector(`.${classes.clear}`)?.getAttribute('aria-label')).toBe('Clear');
  });

  it('puts the list and the options in the overlay container with the anatomy classes', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = mountView(autocompleteView({ defaultValue: 'Cherry' }));
    await user.click(input());
    const list = await screen.findByRole('listbox');
    expect(list.classList.contains(classes.content)).toBe(true);
    expect(container.contains(list)).toBe(false);
    const cherry = screen.getByRole('option', { name: 'Cherry' });
    expect(cherry.classList.contains(classes.option)).toBe(true);
    expect(cherry.querySelector(`.${classes.optionContent}`)?.textContent).toBe('Cherry');
    expect(cherry.querySelector(`.${classes.optionIndicator}`)?.getAttribute('aria-hidden')).toBe('true');
    expect(cherry.querySelector(`.${classes.optionIndicator} svg`)).not.toBeNull();
    expect(screen.getByRole('option', { name: 'Apple' }).querySelector(`.${classes.optionIndicator} svg`)).toBeNull();
  });

  it('puts only the data attributes of the meta on the parts', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(
      autocompleteView(
        { multiple: true, defaultValue: ['Cherry'], required: true, invalid: true, touched: true },
        {
          clear: true,
          items: () => [
            h(AutocompleteGroup, { disabled: true }, () => [
              h(AutocompleteLabel, null, () => 'Citrus'),
              h(AutocompleteItem as never, { value: 'Lemon' }, () => [
                h(AutocompleteOptionLeading, null, () => 'L'),
                h(AutocompleteItemText, null, () => 'Lemon'),
                h(AutocompleteOptionDescription, null, () => 'Sour'),
              ]),
            ]),
            option('Cherry'),
            option('Fig', 'Fig', { disabled: true }),
          ],
        },
      ),
    );
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    await settle();
    const { undeclared, found } = undeclaredData(classes, autocompleteMeta.dataAttrs);
    expect(found).toEqual(expect.arrayContaining(['input', 'clear', 'content', 'option', 'optionGroup']));
    expect(undeclared).toEqual([]);
  });

  it('lets the author add attributes, classes and listeners, but not replace the machine ones', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onClick = vi.fn();
    mountView(
      autocompleteView(
        {},
        { input: { class: 'mine', 'data-test': 'input', role: 'textbox', onClick }, content: { class: 'list' } },
      ),
    );
    expect(input().classList.contains('mine')).toBe(true);
    expect(input().classList.contains(classes.input)).toBe(true);
    expect(input().getAttribute('data-test')).toBe('input');
    expect(input().getAttribute('role')).toBe('combobox');
    await user.click(input());
    expect(onClick).toHaveBeenCalledTimes(1);
    expect((await screen.findByRole('listbox')).classList.contains('list')).toBe(true);
  });

  it('does not open when an author listener prevents the press', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(
      autocompleteView(
        {},
        {
          input: {
            onClick: (event: Event) => {
              event.preventDefault();
            },
          },
        },
      ),
    );
    await user.click(input());
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('shows the clear part while the Autocomplete has a value', () => {
    const { container } = mountView(autocompleteView({ defaultValue: 'Cherry' }, { clear: true }));
    expect(container.querySelector(`.${classes.clear}`)?.hasAttribute('hidden')).toBe(false);
  });
});
