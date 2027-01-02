// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { h, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Chip } from '../../chip';
import { mountView } from '../../internal/tests/mount-helpers';
import { ChipList, type ChipListEntry, type ChipListItem } from '../index';
import { box, chipTexts } from './fixtures';
import { Written, chipElements, last, removeOf } from './written-fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const warning = (spy: { mock: { calls: unknown[][] } }): unknown[][] =>
  spy.mock.calls.filter((call) => String(call[0]).includes('a Chip list has'));

describe('ChipList who draws the chips', () => {
  it.each([
    ['1: empty, none written', () => h(ChipList, { 'aria-label': 'T' }), []],
    ['2: two values, none written', () => h(ChipList, { 'aria-label': 'T', defaultValue: ['A', 'B'] }), ['A', 'B']],
    [
      '2: an empty slot of comments and blanks',
      () => h(ChipList, { 'aria-label': 'T', modelValue: [] }, () => [null, ' ']),
      [],
    ],
    [
      '3: two values, two written',
      () =>
        h(ChipList, { 'aria-label': 'T', modelValue: ['A', 'B'] }, () => [
          h(Chip, null, () => 'One'),
          h(Chip, null, () => 'Two'),
        ]),
      ['One', 'Two'],
    ],
  ])('state %s', (_name, ui, texts) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(ui);
    expect(chipTexts()).toEqual(texts);
    expect(warning(warn)).toEqual([]);
  });

  it('keeps the DOM order chips, text box, hidden inputs', () => {
    mountView(() => h(ChipList, { 'aria-label': 'T', name: 't', modelValue: ['A'] }, () => [h(Chip, null, () => 'A')]));
    const names = [...(document.querySelector('.cck-chip-list')?.children ?? [])].map(
      (child) => child.className || child.tagName,
    );
    expect(names).toEqual(['cck-chip', 'cck-chip-list__input', 'INPUT']);
  });

  it('writes the chips inside the child of asChild', () => {
    mountView(() =>
      h(ChipList, { 'aria-label': 'T', asChild: true, modelValue: ['A'] }, () =>
        h('section', null, [h(Chip, null, () => 'Mine')]),
      ),
    );
    expect(document.querySelector('section.cck-chip-list')).not.toBeNull();
    expect(chipTexts()).toEqual(['Mine']);
    expect(chipElements()).toHaveLength(1);
  });

  it('state 4 and 5: adds and a full clear change the value and the chips together, with no warning', async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() => h(Written, { initial: ['A', 'B'] }));
    await user.type(box(), 'C{Enter}');
    expect(chipTexts()).toEqual(['A', 'B', 'C']);
    await user.click(removeOf('B'));
    expect(chipTexts()).toEqual(['A', 'C']);
    await user.click(removeOf('A'));
    await user.click(removeOf('C'));
    expect(chipElements()).toHaveLength(0);
    expect(warning(warn)).toEqual([]);
    expect(last.current?.changes.map((value) => value.length)).toEqual([3, 2, 1, 0]);
  });

  it('state 6: an unbound list with written chips warns once', async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() =>
      h(ChipList, { 'aria-label': 'T', defaultValue: ['A', 'B'] }, () => [
        h(Chip, null, () => 'A'),
        h(Chip, null, () => 'B'),
      ]),
    );
    expect(warning(warn)).toEqual([]);
    await user.type(box(), 'C{Enter}');
    await user.type(box(), 'D{Enter}');
    expect(chipElements()).toHaveLength(2);
    expect(warning(warn)).toHaveLength(1);
    expect(warning(warn)[0]?.[0]).toBe(
      'CocoKits: a Chip list has 3 values and 2 chips. Write one chip per value, in the same order, and bind the value.',
    );
  });
});

describe('ChipList written chips: remove', () => {
  it.each([
    ['first', 'A', ['B', 'C']],
    ['middle', 'B', ['A', 'C']],
    ['last', 'C', ['A', 'B']],
  ])('removes the %s entry by its button, reports once and focuses the text box', async (_name, text, left) => {
    const user = userEvent.setup();
    mountView(() => h(Written, { initial: ['A', 'B', 'C'] }));
    await user.click(removeOf(text));
    expect(chipTexts()).toEqual(left);
    expect(last.current?.changes).toHaveLength(1);
    expect(last.current?.events).toEqual([`remove:${text}`, 'change']);
    expect(document.activeElement).toBe(box());
  });

  it('removes only the chip at its position when two values are equal', async () => {
    const user = userEvent.setup();
    mountView(() => h(Written, { initial: ['A', 'A', 'B'] }));
    await user.click(screen.getAllByRole('button', { name: 'Remove A' })[1] ?? box());
    expect(last.current?.values.value).toEqual(['A', 'B']);
    expect(chipTexts()).toEqual(['A', 'B']);
  });

  it('keeps an entry that the item object protects', async () => {
    const user = userEvent.setup();
    mountView(() => h(Written, { initial: [{ value: 'Locked', removable: false }, 'B'] }));
    await user.click(removeOf('Locked'));
    expect(last.current?.changes).toHaveLength(0);
    expect(chipTexts()).toEqual(['Locked', 'B']);
  });
});

describe('ChipList written chips: keys read the chips as rendered', () => {
  it.each([
    ['all removable', [true, true, true], 'Remove C'],
    ['the last has no remove button', [true, true, false], 'Remove B'],
  ])('Backspace in the empty box focuses the last chip with a button: %s', async (_name, removable, target) => {
    const user = userEvent.setup();
    mountView(() =>
      h(Written, {
        initial: ['A', 'B', 'C'],
        chip: (_entry: unknown, index: number) => ({ removable: removable[index] }),
      }),
    );
    box().focus();
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: target }));
  });

  it('keeps focus in the box when no chip has a button', async () => {
    const user = userEvent.setup();
    mountView(() => h(Written, { initial: ['A'], chip: () => ({}) }));
    box().focus();
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(box());
  });

  it('Backspace removes the chip and focuses the previous one, Delete the next, else the box', async () => {
    const user = userEvent.setup();
    const first = mountView(() => h(Written, { initial: ['A', 'B', 'C'] }));
    removeOf('B').focus();
    await user.keyboard('{Backspace}');
    expect(chipTexts()).toEqual(['A', 'C']);
    expect(document.activeElement).toBe(removeOf('A'));
    first.unmount();
    mountView(() => h(Written, { initial: ['A', 'B', 'C'] }));
    removeOf('B').focus();
    await user.keyboard('{Delete}');
    expect(chipTexts()).toEqual(['A', 'C']);
    expect(document.activeElement).toBe(removeOf('C'));
    await user.keyboard('{Delete}');
    expect(chipTexts()).toEqual(['A']);
    expect(document.activeElement).toBe(box());
  });

  it('does not remove a chip that shows no remove button', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(Written, {
        initial: ['A', 'B'],
        chip: (_entry: unknown, index: number) => ({ removable: index === 1, selected: false }),
      }),
    );
    screen.getByRole('button', { name: 'A' }).focus();
    await user.keyboard('{Backspace}');
    expect(chipTexts()).toEqual(['A', 'B']);
  });
});

describe('ChipList written chips: toggle and disabled', () => {
  it('flips selected of an item entry and reports once', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(Written, {
        initial: [{ value: 'Pizza', selected: false }],
        chip: (entry: ChipListEntry) => ({ selected: typeof entry === 'string' ? undefined : entry.selected }),
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Pizza' }));
    expect(last.current?.changes).toEqual([[{ value: 'Pizza', selected: true }]]);
    expect(screen.getByRole('button', { name: 'Pizza' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('toggles a chip whose v-model:selected is bound to its item', async () => {
    const events: string[] = [];
    const items = ref<{ value: string; selected?: boolean | undefined }[]>([
      { value: 'A', selected: false },
      { value: 'B', selected: true },
    ]);
    mountView(() =>
      h(
        ChipList,
        {
          'aria-label': 'T',
          modelValue: items.value,
          'onUpdate:modelValue': (next) => {
            events.push('list');
            items.value = next as readonly ChipListItem[] as typeof items.value;
          },
        },
        () =>
          items.value.map((item) =>
            h(
              Chip,
              {
                key: item.value,
                selected: item.selected,
                'onUpdate:selected': (next: boolean | undefined) => {
                  events.push(`chip:${String(next)}`);
                  item.selected = next;
                },
              },
              () => item.value,
            ),
          ),
      ),
    );
    const pressed = (): (string | null)[] =>
      screen.getAllByRole('button').map((button) => button.getAttribute('aria-pressed'));
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(pressed()).toEqual(['true', 'true']);
    expect(items.value.map((item) => item.selected)).toEqual([true, true]);
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(pressed()).toEqual(['false', 'true']);
    expect(events).toEqual(['chip:true', 'list', 'chip:false', 'list']);
  });

  it('leaves a string entry as it is when its chip is pressed', async () => {
    const user = userEvent.setup();
    mountView(() => h(Written, { initial: ['Pizza'], chip: () => ({ defaultSelected: false }) }));
    await user.click(screen.getByRole('button', { name: 'Pizza' }));
    expect(last.current?.changes).toHaveLength(0);
  });

  it.each([['disabled'], ['readonly']])('a %s list disables every written chip', (flag) => {
    mountView(() => h(Written, { initial: ['A', 'B'], listProps: { [flag]: true } }));
    expect(chipElements().map((chip) => chip.hasAttribute('data-disabled'))).toEqual([true, true]);
    expect(document.querySelectorAll('.cck-chip__remove')).toHaveLength(0);
  });

  it('a fieldset disables every written chip', async () => {
    mountView(() => h('fieldset', { disabled: true }, [h(Written, { initial: ['A'] })]));
    await waitFor(() => {
      expect(chipElements()[0]?.hasAttribute('data-disabled')).toBe(true);
    });
  });

  it('a chip is disabled by its own prop too', () => {
    mountView(() =>
      h(Written, {
        initial: ['A', 'B'],
        chip: (_entry: unknown, index: number) => ({ removable: true, disabled: index === 0 }),
      }),
    );
    expect(chipElements().map((chip) => chip.hasAttribute('data-disabled'))).toEqual([true, false]);
  });
});
