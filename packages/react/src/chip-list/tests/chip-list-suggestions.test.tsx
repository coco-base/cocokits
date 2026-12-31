// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChipListEntry } from '../index';
import { box, Hosted, option, stubOverlay, type Change } from './chip-list-suggestions-fixtures';

type User = ReturnType<typeof userEvent.setup>;

interface Row {
  readonly name: string;
  readonly start: readonly ChipListEntry[];
  readonly props?: Record<string, unknown>;
  /** Types, then moves the highlight to the option this names. */
  readonly text: string;
  readonly highlight?: string;
  readonly act: (user: User) => Promise<void>;
  readonly check: (seen: Change[]) => void;
}

const reasons = (seen: Change[]): string[] => seen.map((change) => change.reason);
const values = (seen: Change[]): unknown => seen.at(-1)?.value;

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
      expect(values(seen)).toEqual(['Apple']);
      expect(reasons(seen)).toEqual(['add']);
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
      expect(values(seen)).toEqual([]);
      expect(reasons(seen)).toEqual(['remove']);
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
      expect(values(seen)).toEqual(['kiwi']);
      expect(reasons(seen)).toEqual(['add']);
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
      expect(values(seen)).toEqual(['ap']);
      expect(reasons(seen)).toEqual(['add']);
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
      expect(values(seen)).toEqual(['ba']);
      expect(reasons(seen)).toEqual(['add']);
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
      expect(values(seen)).toEqual(['a', 'b', 'Apple']);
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
      expect(reasons(seen)).toEqual(['remove']);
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
      expect(values(seen)).toEqual([]);
      expect(reasons(seen)).toEqual(['remove']);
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

function must<T>(value: T | null): T {
  if (value === null) throw new Error('Expected the element.');
  return value;
}

/** The text of the highlighted option, read through `aria-activedescendant`. */
const highlighted = (): string =>
  document.getElementById(box().getAttribute('aria-activedescendant') ?? '')?.textContent.trim() ?? '';

describe('Chip list with suggestions', () => {
  beforeEach(() => {
    stubOverlay();
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it.each(rows)('$name', async (row) => {
    const user = userEvent.setup();
    const seen: Change[] = [];
    render(
      <>
        <Hosted initial={row.start} seen={seen} {...row.props} />
        <button>after</button>
      </>,
    );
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

  it('does not open for a disabled or read-only list (11)', async () => {
    const user = userEvent.setup();
    const readOnly = render(<Hosted readOnly />);
    await user.click(box());
    await user.keyboard('{ArrowDown}');
    expect(box().getAttribute('aria-expanded')).toBe('false');
    readOnly.unmount();
    render(<Hosted disabled />);
    box().focus();
    await user.keyboard('{ArrowDown}');
    expect(box().getAttribute('aria-expanded')).toBe('false');
  });
});
