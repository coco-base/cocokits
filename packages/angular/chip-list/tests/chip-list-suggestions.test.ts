import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import type { ChipListEntry } from '@cocokits/machines/chip-list';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubOverlayApis } from '../../tests/overlay-stubs';
import { CckChipListImports, type ChipListChangeDetails } from '../index';

type User = ReturnType<typeof userEvent.setup>;

@Component({
  imports: [...CckChipListImports, ...CckAutocompleteImports],
  template: `
    <div data-testid="root">
      <cck-chip-list
        aria-label="Fruits"
        [(value)]="value"
        [cckAutocomplete]="auto"
        [delimiter]="delimiter()"
        [addOnBlur]="addOnBlur()"
        [max]="max()"
        [disabled]="disabled()"
        [readonly]="readonly()"
        (valueChangeDetails)="seen.push($event)"
      />
      <cck-autocomplete #auto="cckAutocomplete">
        <cck-autocomplete-option value="Apple">Apple</cck-autocomplete-option>
        <cck-autocomplete-option value="Apricot">Apricot</cck-autocomplete-option>
        <cck-autocomplete-option value="Banana">Banana</cck-autocomplete-option>
      </cck-autocomplete>
    </div>
    <button>after</button>
  `,
})
class Host {
  readonly value = signal<ChipListEntry[]>([]);
  readonly delimiter = signal<string | undefined>(undefined);
  readonly addOnBlur = signal(false);
  readonly max = signal<number | undefined>(undefined);
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly seen: ChipListChangeDetails<ChipListEntry>[] = [];
}

const box = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox');
const option = (name: string): HTMLElement => screen.getByRole('option', { name, hidden: true });
const value = (host: Host): readonly ChipListEntry[] => host.value();
const reasons = (host: Host): string[] => host.seen.map((change) => change.reason);

interface Row {
  readonly name: string;
  readonly start: readonly ChipListEntry[];
  readonly setup?: (host: Host) => void;
  /** Types, then moves the highlight when `highlight` names an option. */
  readonly text: string;
  readonly highlight?: string;
  readonly act: (user: User, host: Host) => Promise<void>;
  readonly check: (host: Host) => void;
}

const rows: readonly Row[] = [
  {
    name: '1 typing opens the suggestions, filtered, multiselectable, no change',
    start: [],
    text: 'ap',
    act: async () => {
      await Promise.resolve();
    },
    check: (host) => {
      expect(box().getAttribute('aria-expanded')).toBe('true');
      expect(screen.getByRole('listbox').getAttribute('aria-multiselectable')).toBe('true');
      expect(screen.getAllByRole('option').map((o) => o.textContent.trim())).toEqual(['Apple', 'Apricot']);
      expect(host.seen).toHaveLength(0);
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
    check: (host) => {
      expect(value(host)).toEqual(['Apple']);
      expect(reasons(host)).toEqual(['add']);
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
    check: (host) => {
      expect(value(host)).toEqual([]);
      expect(reasons(host)).toEqual(['remove']);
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
    check: (host) => {
      expect(value(host)).toEqual(['kiwi']);
      expect(reasons(host)).toEqual(['add']);
      expect(box().value).toBe('');
    },
  },
  {
    name: '5 the delimiter adds the typed text, never the highlighted option',
    start: [],
    setup: (host) => {
      host.delimiter.set(',');
    },
    text: 'ap',
    highlight: 'Apple',
    act: async (user) => {
      await user.keyboard(',');
    },
    check: (host) => {
      expect(value(host)).toEqual(['ap']);
      expect(reasons(host)).toEqual(['add']);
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
    check: (host) => {
      expect(box().getAttribute('aria-expanded')).toBe('false');
      expect(box().value).toBe('ba');
      expect(host.seen).toHaveLength(0);
    },
  },
  {
    name: '7 Tab closes and addOnBlur adds the text',
    start: [],
    setup: (host) => {
      host.addOnBlur.set(true);
    },
    text: 'ba',
    act: async (user) => {
      await user.tab();
    },
    check: (host) => {
      expect(box().getAttribute('aria-expanded')).toBe('false');
      expect(value(host)).toEqual(['ba']);
      expect(reasons(host)).toEqual(['add']);
    },
  },
  {
    name: '8 the option that fills the list closes the suggestions and takes the text box away',
    start: ['a', 'b'],
    setup: (host) => {
      host.max.set(3);
    },
    text: '',
    highlight: 'Apple',
    act: async (user) => {
      await user.keyboard('{Enter}');
    },
    check: (host) => {
      expect(value(host)).toEqual(['a', 'b', 'Apple']);
      expect(reasons(host)).toEqual(['add']);
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(document.activeElement?.getAttribute('role')).toBe('group');
    },
  },
  {
    name: '9 removing a chip by its button leaves the option not chosen',
    start: ['Apple'],
    text: '',
    act: async (user, host) => {
      await user.keyboard('{Escape}');
      await user.click(screen.getByRole('button', { name: /remove/i }));
      await user.keyboard('{ArrowDown}');
      expect(value(host)).toEqual([]);
    },
    check: (host) => {
      expect(reasons(host)).toEqual(['remove']);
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
    check: (host) => {
      expect(host.seen).toHaveLength(0);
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
    check: (host) => {
      expect(box().getAttribute('aria-expanded')).toBe('false');
      expect(box().value).toBe('ba');
      expect(host.seen).toHaveLength(0);
    },
  },
  {
    name: '13 an item object is chosen by its text and removed by Enter',
    start: [{ value: 'Apple' }],
    text: '',
    highlight: 'Apple',
    act: async (user, host) => {
      expect(option('Apple').getAttribute('aria-selected')).toBe('true');
      await user.keyboard('{Enter}');
      expect(value(host)).toEqual([]);
    },
    check: (host) => {
      expect(reasons(host)).toEqual(['remove']);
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
    check: (host) => {
      expect(host.seen).toHaveLength(0);
      expect(option('Apple').getAttribute('aria-selected')).toBe('true');
    },
  },
  {
    name: '15 a prevented Enter is left alone by both parts, with an option highlighted',
    start: [],
    text: 'ap',
    highlight: 'Apple',
    act: async (user) => {
      await pressPreventedEnter(user);
    },
    check: (host) => {
      expect(host.seen).toHaveLength(0);
      expect(box().value).toBe('ap');
      expect(box().getAttribute('aria-expanded')).toBe('true');
    },
  },
  {
    name: '16 a prevented Enter is left alone with no option shown',
    start: [],
    text: 'kiwi',
    act: async (user) => {
      await pressPreventedEnter(user);
    },
    check: (host) => {
      expect(host.seen).toHaveLength(0);
      expect(box().value).toBe('kiwi');
    },
  },
];

/** An Enter a capture listener on the list root prevents before the text box and its Autocomplete see it. */
async function pressPreventedEnter(user: User): Promise<void> {
  const root = screen.getByTestId('root');
  const prevent = (event: KeyboardEvent): void => {
    if (event.key === 'Enter') event.preventDefault();
  };
  root.addEventListener('keydown', prevent, { capture: true });
  await user.keyboard('{Enter}');
  root.removeEventListener('keydown', prevent, { capture: true });
}

describe('Chip list with suggestions', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(rows)('$name', async (row) => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.value.set([...row.start]);
    row.setup?.(host);
    await fixture.whenStable();
    await user.click(box());
    if (row.text !== '') await user.keyboard(row.text);
    else if (box().getAttribute('aria-expanded') !== 'true') await user.keyboard('{ArrowDown}');
    if (row.highlight !== undefined) {
      await user.keyboard('{ArrowDown}');
      const active = box().getAttribute('aria-activedescendant');
      if (document.getElementById(active ?? '')?.textContent.trim() !== row.highlight) {
        await user.keyboard('{ArrowDown}');
      }
    }
    await row.act(user, host);
    row.check(host);
  });

  it('does not open for a disabled or read-only list (11)', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    fixture.componentInstance.readonly.set(true);
    await fixture.whenStable();
    await user.click(box());
    await user.keyboard('{ArrowDown}');
    expect(box().getAttribute('aria-expanded')).toBe('false');
    fixture.componentInstance.readonly.set(false);
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    box().focus();
    await user.keyboard('{ArrowDown}');
    expect(box().getAttribute('aria-expanded')).toBe('false');
  });
});
