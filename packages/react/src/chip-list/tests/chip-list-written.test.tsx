// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Chip } from '../../chip';
import { ChipList, type ChipListEntry, type ChipListItem } from '../index';
import { chipTexts, chips, removeOf, textbox } from './fixtures';
import { Written } from './written-fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const warning = (spy: { mock: { calls: unknown[][] } }): unknown[][] =>
  spy.mock.calls.filter((call) => String(call[0]).includes('a Chip list has'));

describe('ChipList who draws the chips', () => {
  it.each([
    ['1: empty, none written', <ChipList key="a" aria-label="T" />, []],
    ['2: two values, none written', <ChipList key="b" aria-label="T" defaultValue={['A', 'B']} />, ['A', 'B']],
    [
      '1: empty list, only empty children',
      <ChipList key="c" aria-label="T" value={[]}>
        {[]}
        {null}
        {false}
      </ChipList>,
      [],
    ],
    [
      '3: two values, two written',
      <ChipList key="d" aria-label="T" value={['A', 'B']}>
        <Chip>One</Chip>
        <Chip>Two</Chip>
      </ChipList>,
      ['One', 'Two'],
    ],
  ])('state %s', (_name, ui, texts) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(ui);
    expect(chipTexts()).toEqual(texts);
    expect(warning(warn)).toEqual([]);
  });

  it('keeps the DOM order chips, text box, hidden inputs', () => {
    render(
      <ChipList aria-label="T" name="t" value={['A']}>
        <Chip>A</Chip>
      </ChipList>,
    );
    const list = document.querySelector('.cck-chip-list');
    const names = [...(list?.children ?? [])].map((child) => child.className || child.tagName);
    expect(names).toEqual(['cck-chip', 'cck-chip-list__input', 'INPUT']);
  });

  it('state 4 and 5: adds and a full clear change the value and the chips in one render, with no warning', async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const onChange = vi.fn();
    render(<Written initial={['A', 'B']} onChange={onChange} />);
    await user.type(textbox(), 'C{Enter}');
    expect(chipTexts()).toEqual(['A', 'B', 'C']);
    await user.click(removeOf('B'));
    expect(chipTexts()).toEqual(['A', 'C']);
    await user.click(removeOf('A'));
    await user.click(removeOf('C'));
    expect(chips()).toHaveLength(0);
    expect(warning(warn)).toEqual([]);
    expect(onChange.mock.calls.map((call: readonly (readonly unknown[])[]) => call[0]?.length)).toEqual([3, 2, 1, 0]);
  });

  it('state 6: an unbound list with written chips warns once', async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <ChipList aria-label="T" defaultValue={['A', 'B']}>
        <Chip>A</Chip>
        <Chip>B</Chip>
      </ChipList>,
    );
    expect(warning(warn)).toEqual([]);
    await user.type(textbox(), 'C{Enter}');
    await user.type(textbox(), 'D{Enter}');
    expect(chips()).toHaveLength(2);
    expect(warning(warn)).toHaveLength(1);
    expect(warning(warn)[0]?.[0]).toBe(
      'CocoKits: a Chip list has 3 values and 2 chips. Write one chip per value, in the same order, and bind the value.',
    );
  });

  it('writes no warning in StrictMode for a bound list', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <StrictMode>
        <Written initial={['A', 'B']} />
      </StrictMode>,
    );
    expect(warning(warn)).toEqual([]);
  });
});

describe('ChipList written chips: remove', () => {
  it.each([
    ['first', 'A', ['B', 'C']],
    ['middle', 'B', ['A', 'C']],
    ['last', 'C', ['A', 'B']],
  ])('removes the %s entry by its button, reports once and focuses the text box', async (_name, text, left) => {
    const user = userEvent.setup();
    const order: string[] = [];
    const onChange = vi.fn((_value: readonly ChipListEntry[], details: { reason: string }) => {
      order.push(`change:${details.reason}`);
    });
    render(
      <Written
        initial={['A', 'B', 'C']}
        onChange={onChange}
        chip={(entry) => ({
          removable: true,
          onRemove: () => order.push(`remove:${typeof entry === 'string' ? entry : entry.value}`),
        })}
      />,
    );
    await user.click(removeOf(text));
    expect(chipTexts()).toEqual(left);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(order).toEqual([`remove:${text}`, 'change:remove']);
    expect(document.activeElement).toBe(textbox());
  });

  it('removes only the chip at its position when two values are equal', async () => {
    const user = userEvent.setup();
    render(<Written initial={['A', 'A', 'B']} />);
    await user.click(screen.getAllByRole('button', { name: 'Remove A' })[1] ?? textbox());
    expect(chipTexts()).toEqual(['A', 'B']);
  });

  it('keeps an entry that the item object protects', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Written initial={[{ value: 'Locked', removable: false }, 'B']} onChange={onChange} />);
    await user.click(removeOf('Locked'));
    expect(onChange).not.toHaveBeenCalled();
    expect(chipTexts()).toEqual(['Locked', 'B']);
  });
});

describe('ChipList written chips: keys read the chips as rendered', () => {
  it.each([
    ['all removable', [true, true, true], 'Remove C'],
    ['the last has no remove button', [true, true, false], 'Remove B'],
  ])('Backspace in the empty box focuses the last chip with a button: %s', async (_name, removable, target) => {
    const user = userEvent.setup();
    render(<Written initial={['A', 'B', 'C']} chip={(_entry, index) => ({ removable: removable[index] ?? false })} />);
    textbox().focus();
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: target }));
  });

  it('keeps focus in the box when no chip has a button', async () => {
    const user = userEvent.setup();
    render(<Written initial={['A']} chip={() => ({})} />);
    textbox().focus();
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(textbox());
  });

  it('Backspace removes the chip and focuses the previous one, Delete the next, else the box', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Written initial={['A', 'B', 'C']} />);
    removeOf('B').focus();
    await user.keyboard('{Backspace}');
    expect(chipTexts()).toEqual(['A', 'C']);
    expect(document.activeElement).toBe(removeOf('A'));
    unmount();
    render(<Written initial={['A', 'B', 'C']} />);
    removeOf('B').focus();
    await user.keyboard('{Delete}');
    expect(chipTexts()).toEqual(['A', 'C']);
    expect(document.activeElement).toBe(removeOf('C'));
    await user.keyboard('{Delete}');
    expect(chipTexts()).toEqual(['A']);
    expect(document.activeElement).toBe(textbox());
  });

  it('does not remove a chip that shows no remove button', async () => {
    const user = userEvent.setup();
    render(<Written initial={['A', 'B']} chip={(_entry, index) => ({ removable: index === 1, selected: false })} />);
    screen.getByRole('button', { name: 'A' }).focus();
    await user.keyboard('{Backspace}');
    expect(chipTexts()).toEqual(['A', 'B']);
  });
});

describe('ChipList written chips: toggle and disabled', () => {
  it('flips selected of an item entry and reports toggle', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const select = vi.fn();
    render(
      <Written
        initial={[{ value: 'Pizza', selected: false }]}
        onChange={onChange}
        chip={(entry) => ({
          selected: typeof entry === 'string' ? undefined : entry.selected,
          onSelectedChange: select,
        })}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Pizza' }));
    expect(select).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(
      [{ value: 'Pizza', selected: true }],
      expect.objectContaining({ reason: 'toggle' }),
    );
    expect(screen.getByRole('button', { name: 'Pizza' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('toggles a chip whose onSelectedChange updates the same list state', async () => {
    function Host() {
      const [items, setItems] = useState<readonly ChipListItem[]>([
        { value: 'A', selected: false },
        { value: 'B', selected: true },
      ]);
      const select = (value: string, selected: boolean): void => {
        setItems((all) => all.map((item) => (item.value === value ? { ...item, selected } : item)));
      };
      return (
        <ChipList
          aria-label="T"
          value={items}
          onValueChange={(next) => {
            setItems(next as readonly ChipListItem[]);
          }}
        >
          {items.map(({ value, selected }) => (
            <Chip
              key={value}
              selected={selected}
              onSelectedChange={(next) => {
                select(value, next);
              }}
            >
              {value}
            </Chip>
          ))}
        </ChipList>
      );
    }
    render(<Host />);
    const pressed = () => screen.getAllByRole('button').map((button) => button.getAttribute('aria-pressed'));
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(pressed()).toEqual(['true', 'true']);
    await userEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(pressed()).toEqual(['false', 'true']);
  });

  it('leaves a string entry as it is when its chip is pressed', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Written initial={['Pizza']} onChange={onChange} chip={() => ({ defaultSelected: false })} />);
    await user.click(screen.getByRole('button', { name: 'Pizza' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([['disabled'], ['readOnly']] as const)('a %s list disables every written chip', (flag) => {
    render(<Written initial={['A', 'B']} {...{ [flag]: true }} chip={() => ({ removable: true })} />);
    expect(chips().map((chip) => chip.hasAttribute('data-disabled'))).toEqual([true, true]);
    expect(document.querySelectorAll('.cck-chip__remove')).toHaveLength(0);
  });

  it('a fieldset disables every written chip', () => {
    render(
      <fieldset disabled>
        <Written initial={['A']} />
      </fieldset>,
    );
    expect(chips()[0]?.hasAttribute('data-disabled')).toBe(true);
  });

  it('a chip is disabled by its own prop too', () => {
    render(<Written initial={['A', 'B']} chip={(_entry, index) => ({ removable: true, disabled: index === 0 })} />);
    expect(chips().map((chip) => chip.hasAttribute('data-disabled'))).toEqual([true, false]);
  });
});
