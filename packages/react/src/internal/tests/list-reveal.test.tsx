// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Autocomplete } from '../../autocomplete';
import { Select } from '../../select';
import { stubTopLayer } from '../../select/tests/fixtures';
import { TimePicker } from '../../time-picker';
import { strict } from './choice-fixtures';

/** The option of each scroll, and whether the list knew its room then: a list that gets its room later gets shorter. */
const scrolled: { option: string; hasRoom: boolean }[] = [];

beforeEach(() => {
  scrolled.length = 0;
  stubTopLayer().mockImplementation(function (this: Element) {
    const list = this.closest<HTMLElement>('[role="listbox"]');
    scrolled.push({
      option: this.textContent.trim(),
      hasRoom: list !== null && list.style.getPropertyValue('--available-height') !== '',
    });
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface ListRow {
  readonly name: string;
  readonly list: (isOpen: boolean) => ReactElement;
  readonly chosen: string;
}

const select = (isOpen: boolean, forceMount: boolean): ReactElement => (
  <Select.Root defaultOpen={isOpen} defaultValue="Pizza">
    <Select.Trigger aria-label="Dish">
      <Select.Value />
    </Select.Trigger>
    <Select.Content forceMount={forceMount}>
      <Select.Item value="Cake">Cake</Select.Item>
      <Select.Item value="Pizza">Pizza</Select.Item>
    </Select.Content>
  </Select.Root>
);

const rows: readonly ListRow[] = [
  { name: 'Select', list: (isOpen) => select(isOpen, false), chosen: 'Pizza' },
  { name: 'Select with forceMount', list: (isOpen) => select(isOpen, true), chosen: 'Pizza' },
  {
    name: 'Autocomplete',
    list: (isOpen) => (
      <Autocomplete.Root defaultOpen={isOpen} defaultValue="Pizza">
        <Autocomplete.Input aria-label="Dish" />
        <Autocomplete.Content>
          <Autocomplete.Item value="Cake">Cake</Autocomplete.Item>
          <Autocomplete.Item value="Pizza">Pizza</Autocomplete.Item>
        </Autocomplete.Content>
      </Autocomplete.Root>
    ),
    chosen: 'Pizza',
  },
  {
    name: 'Time picker',
    list: (isOpen) => (
      <TimePicker.Root
        aria-label="Start"
        locale="en-US"
        defaultOpen={isOpen}
        defaultValue={new Date(2026, 11, 5, 14, 30)}
      />
    ),
    chosen: '2:30 PM',
  },
];

describe('the chosen option when a list opens', () => {
  it.each(rows)('$name scrolls to it once the list knows its room, on every open', async ({ list, chosen }) => {
    const user = userEvent.setup();
    render(strict(list(false)));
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
      render(strict(list(true)));
      await waitFor(() => {
        expect(scrolled).toEqual([{ option: chosen, hasRoom: true }]);
      });
    },
  );
});
