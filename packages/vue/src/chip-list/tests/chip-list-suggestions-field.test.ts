// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { mountView } from '../../internal/tests/mount-helpers';
import type { ChipListEntry } from '../index';
import { box, hosted, must, nextTask, stubOverlayBrowser, type HostedOptions } from './chip-list-suggestions-fixtures';

const WARNING =
  'CocoKits: an Autocomplete inside a Chip list takes its value and text from the list. Bind them on the Chip list.';

/** The list in a field with a Label and a Hint, inside a form with a reset button. */
function field(listProps: Record<string, unknown> = {}, options: HostedOptions = {}): () => ReturnType<typeof h>[] {
  const view = hosted(
    { 'aria-label': undefined, ...listProps },
    {
      ...options,
      wrap: (list) =>
        h(FormField, null, {
          label: () => h(Label, null, () => 'Fruits'),
          default: () => list,
          hint: () => h(Hint, null, () => 'Pick or type.'),
        }),
    },
  );
  return () => [h('form', null, [...view(), h('button', { type: 'reset' }, 'Reset')])];
}

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Chip list with suggestions in a field', () => {
  it('names the text box and the listbox with the label, describes it with the hint, and warns about nothing (20)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    mountView(field());
    await user.click(box());
    await user.keyboard('{ArrowDown}');
    const label = must(document.querySelector('label'));
    const hint = must(document.querySelector('.cck-hint'));
    expect(screen.getByRole('combobox', { name: 'Fruits' })).toBe(box());
    expect(label.getAttribute('for')).toBe(box().id);
    expect(box().getAttribute('aria-describedby')?.split(' ')).toContain(hint.id);
    expect(screen.getByRole('listbox').getAttribute('aria-labelledby')).toBe(label.id);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(warn).not.toHaveBeenCalled();
  });

  it('names the listbox with the label of the field with an empty aria-label and aria-labelledby', async () => {
    const user = userEvent.setup();
    mountView(field({ 'aria-label': '', 'aria-labelledby': '' }));
    await user.click(box());
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox').getAttribute('aria-labelledby')).toBe(document.querySelector('label')?.id);
  });

  it('carries only data-state and data-multiple of the Autocomplete, in every state (30)', () => {
    const dataNames = (): string[] =>
      box()
        .getAttributeNames()
        .filter((name) => name.startsWith('data-'));
    const states = [{}, { required: true, invalid: true }, { readonly: true }, { disabled: true }];
    for (const state of states) {
      const view = mountView(hosted(state));
      expect(dataNames().sort()).toEqual(['data-multiple', 'data-state']);
      expect(box().getAttribute('data-multiple')).toBe('');
      view.unmount();
    }
  });

  it('keeps the facts of the list on the text box', () => {
    mountView(hosted({ required: true }));
    expect(box().getAttribute('aria-required')).toBe('true');
    expect(box().getAttribute('role')).toBe('combobox');
    expect(box().getAttribute('aria-autocomplete')).toBe('list');
    expect(box().getAttribute('autocomplete')).toBe('off');
    expect(box().classList.contains('cck-chip-list__input')).toBe(true);
    expect(box().classList.contains('cck-autocomplete__input')).toBe(true);
    expect(box().hasAttribute('name')).toBe(false);
  });

  it('sends the chosen and the typed values with the name, and resets to the mount value (22)', async () => {
    const user = userEvent.setup();
    const seen: ChipListEntry[][] = [];
    mountView(field({ name: 'tags' }, { initial: ['Cherry'], seen }));
    const form = must(document.querySelector('form'));
    await user.click(box());
    await user.keyboard('{ArrowDown}{Enter}');
    await user.keyboard('{ArrowDown}{Enter}');
    await user.keyboard('kiwi{Enter}');
    const expected = ['Cherry', 'Apple', 'Apricot', 'kiwi'];
    expect(seen.at(-1)).toEqual(expected);
    expect(new FormData(form).getAll('tags')).toEqual(expected);
    expect(document.querySelectorAll('input[name]')).toHaveLength(expected.length);
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    await nextTask();
    expect(seen.at(-1)).toEqual(['Cherry']);
    expect(box().getAttribute('aria-expanded')).toBe('false');
  });
});

describe('Chip list with a bound AutocompleteRoot', () => {
  it('logs one warning for a Root with a bound modelValue (25)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(hosted({}, { root: { modelValue: ['Apple'] } }));
    await nextTask();
    expect(warn.mock.calls.filter(([message]) => message === WARNING)).toHaveLength(1);
  });

  it('logs nothing for a Root that binds nothing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(hosted());
    await nextTask();
    expect(warn).not.toHaveBeenCalled();
  });
});
