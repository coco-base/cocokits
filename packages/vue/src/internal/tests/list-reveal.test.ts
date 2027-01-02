// @vitest-environment jsdom
import { userEvent } from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { h, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutocompleteContent, AutocompleteInput, AutocompleteItem, AutocompleteRoot } from '../../autocomplete';
import { SelectContent, SelectItem, SelectRoot, SelectTrigger, SelectValue } from '../../select';
import { TimePickerContent, TimePickerField, TimePickerRoot, TimePickerTrigger } from '../../time-picker';
import { mountView } from './mount-helpers';
import { stubOverlayBrowser } from './stub-overlay-browser';

/** The option of each scroll, and whether the list knew its room then: a list that gets its room later gets shorter. */
const scrolled: { option: string; hasRoom: boolean }[] = [];

beforeEach(() => {
  scrolled.length = 0;
  stubOverlayBrowser().mockImplementation(function (this: Element) {
    const list = this.closest<HTMLElement>('[role="listbox"]');
    scrolled.push({
      option: this.textContent.trim(),
      hasRoom: list !== null && list.style.getPropertyValue('--available-height') !== '',
    });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

interface ListRow {
  readonly name: string;
  readonly list: (defaultOpen: boolean) => VNode;
  readonly chosen: string;
}

const select = (defaultOpen: boolean, forceMount: boolean): VNode =>
  h(SelectRoot as Component, { defaultOpen, defaultValue: 'Pizza' }, () => [
    h(SelectTrigger, { 'aria-label': 'Dish' }, () => h(SelectValue)),
    h(SelectContent, { forceMount }, () =>
      ['Cake', 'Pizza'].map((value) => h(SelectItem as Component, { key: value, value }, () => value)),
    ),
  ]);

const rows: readonly ListRow[] = [
  { name: 'Select', list: (defaultOpen) => select(defaultOpen, false), chosen: 'Pizza' },
  { name: 'Select with forceMount', list: (defaultOpen) => select(defaultOpen, true), chosen: 'Pizza' },
  {
    name: 'Autocomplete',
    list: (defaultOpen) =>
      h(AutocompleteRoot as Component, { defaultOpen, defaultValue: 'Pizza' }, () => [
        h(AutocompleteInput as Component, { 'aria-label': 'Dish' }),
        h(AutocompleteContent, null, () =>
          ['Cake', 'Pizza'].map((value) => h(AutocompleteItem as Component, { key: value, value }, () => value)),
        ),
      ]),
    chosen: 'Pizza',
  },
  {
    name: 'Time picker',
    list: (defaultOpen) =>
      h(
        TimePickerRoot as Component,
        { 'aria-label': 'Start', locale: 'en-US', defaultOpen, defaultValue: new Date(2026, 11, 5, 14, 30) },
        () => [h(TimePickerField), h(TimePickerTrigger), h(TimePickerContent)],
      ),
    chosen: '2:30 PM',
  },
];

describe('the chosen option when a list opens', () => {
  it.each(rows)('$name scrolls to it once the list knows its room, on every open', async ({ list, chosen }) => {
    const user = userEvent.setup();
    mountView(() => list(false));
    for (let round = 0; round < 2; round += 1) {
      scrolled.length = 0;
      screen.getByRole('combobox').focus();
      await user.keyboard('{ArrowDown}');
      await waitFor(() => {
        expect(scrolled).toEqual([{ option: chosen, hasRoom: true }]);
      });
      await user.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBeNull();
      });
    }
  });

  it.each(rows.filter(({ name }) => name !== 'Autocomplete'))(
    '$name scrolls to it once the list knows its room, when it is open at the start',
    async ({ list, chosen }) => {
      mountView(() => list(true));
      await waitFor(() => {
        expect(scrolled).toEqual([{ option: chosen, hasRoom: true }]);
      });
    },
  );
});
