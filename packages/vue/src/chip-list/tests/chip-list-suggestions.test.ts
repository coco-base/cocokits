// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import type { ChipListEntry } from '../index';
import { box, hosted, must, option, stubOverlayBrowser } from './chip-list-suggestions-fixtures';

type User = ReturnType<typeof userEvent.setup>;

interface Row {
  readonly name: string;
  readonly start: readonly ChipListEntry[];
  readonly props?: Record<string, unknown>;
  /** Types this text, then moves the highlight to the option `highlight` names. */
  readonly text: string;
  readonly highlight?: string;
  readonly act: (user: User) => Promise<void>;
  /** `seen` is every value the list reported, in order. */
  readonly check: (seen: ChipListEntry[][]) => void;
}

const last = (seen: ChipListEntry[][]): unknown => seen.at(-1);

/** An Enter that a capture listener on the list root prevents before the text box and its Autocomplete see it. */
async function pressPreventedEnter(user: User): Promise<void> {
  const root = must(document.querySelector('.cck-chip-list'));
  const prevent = (event: Event): void => {
    if (event instanceof KeyboardEvent && event.key === 'Enter') event.preventDefault();
  };
  root.addEventListener('keydown', prevent, { capture: true });
  await user.keyboard('{Enter}');
  root.removeEventListener('keydown', prevent, { capture: true });
}

const rows: readonly Row[] = [
  {
    name: '1 typing opens the suggestions, filtered, multiselectable, no change',
    start: [],
    text: 'ap',
    act: () => Promise.resolve(),
    check: (seen) => {
      expect(box().getAttribute('aria-expanded')).toBe('true');
      expect(screen.getByRole('listbox').getAttribute('aria-multiselectable')).toBe('true');
      expect(screen.getAllByRole('option').map((o) => o.textContent.trim())).toEqual(['Apple', 'Apricot']);
      expect(seen).toHaveLength(0);
    },
  },
  {
    name: '2 Enter on a highlighted option adds it, keeps the list open',
    start: [],
    text: 'ap',
    highlight: 'Apple',
    act: async (user) => {
      await user.keyboard('{Enter}');
    },
    check: (seen) => {
      expect(seen).toEqual([['Apple']]);
      expect(box().value).toBe('');
      expect(box().getAttribute('aria-expanded')).toBe('true');
      expect(option('Apple').getAttribute('aria-selected')).toBe('true');
    },
  },
  {
    name: '3 Enter on a chosen option removes it',
    start: ['Apple'],
    text: '',
    highlight: 'Apple',
    act: async (user) => {
      await user.keyboard('{Enter}');
    },
    check: (seen) => {
      expect(seen).toEqual([[]]);
      expect(box().getAttribute('aria-expanded')).toBe('true');
    },
  },
  {
    name: '4 Enter with no option shown adds the text',
    start: [],
    text: 'kiwi',
    act: async (user) => {
      await user.keyboard('{Enter}');
    },
    check: (seen) => {
      expect(seen).toEqual([['kiwi']]);
      expect(box().value).toBe('');
    },
  },
  {
    name: '5 the delimiter adds the typed text, never the highlighted option',
    start: [],
    props: { delimiter: ',' },
    text: 'ap',
    highlight: 'Apple',
    act: async (user) => {
      await user.keyboard(',');
    },
    check: (seen) => {
      expect(seen).toEqual([['ap']]);
      expect(box().value).toBe('');
    },
  },
  {
    name: '6 Escape closes and keeps the text',
    start: ['Apple'],
    text: 'ba',
    act: async (user) => {
      await user.keyboard('{Escape}');
    },
    check: (seen) => {
      expect(box().getAttribute('aria-expanded')).toBe('false');
      expect(box().value).toBe('ba');
      expect(seen).toHaveLength(0);
    },
  },
  {
    name: '7 Tab closes and addOnBlur adds the text',
    start: [],
    props: { addOnBlur: true },
    text: 'ba',
    act: async (user) => {
      await user.tab();
    },
    check: (seen) => {
      expect(box().getAttribute('aria-expanded')).toBe('false');
      expect(seen).toEqual([['ba']]);
    },
  },
  {
    name: '8 the option that fills the list closes the suggestions and takes the text box away',
    start: ['a', 'b'],
    props: { max: 3 },
    text: '',
    highlight: 'Apple',
    act: async (user) => {
      await user.keyboard('{Enter}');
    },
    check: (seen) => {
      expect(seen).toEqual([['a', 'b', 'Apple']]);
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(document.activeElement?.getAttribute('role')).toBe('group');
    },
  },
  {
    name: '9 removing a chip by its button leaves the option not chosen',
    start: ['Apple'],
    text: '',
    act: async (user) => {
      await user.keyboard('{Escape}');
      await user.click(screen.getByRole('button', { name: 'Remove Apple' }));
      await user.keyboard('{ArrowDown}');
    },
    check: (seen) => {
      expect(seen).toEqual([[]]);
      expect(option('Apple').getAttribute('aria-selected')).not.toBe('true');
    },
  },
  {
    name: '10 Backspace in the empty box focuses the last chip and closes the suggestions',
    start: ['Apple'],
    text: '',
    act: async (user) => {
      await user.keyboard('{Backspace}');
    },
    check: (seen) => {
      expect(seen).toHaveLength(0);
      expect(document.activeElement?.tagName).toBe('BUTTON');
      expect(box().getAttribute('aria-expanded')).toBe('false');
    },
  },
  {
    name: '12 a press outside closes, keeps the text and changes nothing',
    start: ['Apple'],
    text: 'ba',
    act: async (user) => {
      await user.click(screen.getByRole('button', { name: 'after' }));
    },
    check: (seen) => {
      expect(box().getAttribute('aria-expanded')).toBe('false');
      expect(box().value).toBe('ba');
      expect(seen).toHaveLength(0);
    },
  },
  {
    name: '13 an item object is chosen by its text and removed by Enter',
    start: [{ value: 'Apple' }],
    text: '',
    highlight: 'Apple',
    act: async (user) => {
      expect(option('Apple').getAttribute('aria-selected')).toBe('true');
      await user.keyboard('{Enter}');
    },
    check: (seen) => {
      expect(last(seen)).toEqual([]);
      expect(seen).toHaveLength(1);
    },
  },
  {
    name: '14 a locked item stays, nothing is reported',
    start: [{ value: 'Apple', removable: false }],
    text: '',
    highlight: 'Apple',
    act: async (user) => {
      await user.keyboard('{Enter}');
    },
    check: (seen) => {
      expect(seen).toHaveLength(0);
      expect(option('Apple').getAttribute('aria-selected')).toBe('true');
    },
  },
  {
    name: '15 a prevented Enter is left alone by both parts, with an option highlighted',
    start: [],
    text: 'ap',
    highlight: 'Apple',
    act: pressPreventedEnter,
    check: (seen) => {
      expect(seen).toHaveLength(0);
      expect(box().value).toBe('ap');
      expect(box().getAttribute('aria-expanded')).toBe('true');
    },
  },
  {
    name: '16 a prevented Enter is left alone with no option shown',
    start: [],
    text: 'kiwi',
    act: pressPreventedEnter,
    check: (seen) => {
      expect(seen).toHaveLength(0);
      expect(box().value).toBe('kiwi');
    },
  },
];

/** The text of the highlighted option, read through `aria-activedescendant`. */
const highlighted = (): string =>
  document.getElementById(box().getAttribute('aria-activedescendant') ?? '')?.textContent.trim() ?? '';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Chip list with suggestions', () => {
  it.each(rows)('$name', async (row) => {
    const user = userEvent.setup();
    const seen: ChipListEntry[][] = [];
    mountView(hosted(row.props, { initial: row.start, seen }));
    await user.click(box());
    if (row.text !== '') await user.keyboard(row.text);
    else if (box().getAttribute('aria-expanded') !== 'true') await user.keyboard('{ArrowDown}');
    if (row.highlight !== undefined) {
      await user.keyboard('{ArrowDown}');
      if (highlighted() !== row.highlight) await user.keyboard('{ArrowDown}');
    }
    await row.act(user);
    row.check(seen);
  });

  it.each([
    ['read-only', { readonly: true }],
    ['disabled', { disabled: true }],
  ])('does not open for a %s list (11)', async (_name, props) => {
    const user = userEvent.setup();
    mountView(hosted(props));
    box().focus();
    await user.keyboard('{ArrowDown}');
    expect(box().getAttribute('aria-expanded')).toBe('false');
  });
});
