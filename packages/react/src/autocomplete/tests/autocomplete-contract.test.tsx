// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { autocompleteAnatomy, autocompleteMeta } from '@cocokits/machines/autocomplete';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { undeclaredData } from '../../internal/tests/declared-data';
import { Autocomplete } from '../index';
import { active, Example, Fruits, gone, input, Opt, stubTopLayer } from './fixtures';

const classes: Readonly<Record<string, string>> = autocompleteAnatomy.classes;

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** Every part once: a group with a label, a described option with a leading part, a separator and the clear part. */
function AllParts(): ReactElement {
  return (
    <Fruits clear multiple required invalid defaultValue={['Cherry']}>
      <Autocomplete.Group>
        <Autocomplete.GroupLabel>Stone</Autocomplete.GroupLabel>
        <Autocomplete.Item value="Cherry">
          <Autocomplete.OptionLeading>C</Autocomplete.OptionLeading>
          <Autocomplete.ItemIndicator />
          <Autocomplete.ItemText>Cherry</Autocomplete.ItemText>
          <Autocomplete.OptionDescription>Sweet</Autocomplete.OptionDescription>
        </Autocomplete.Item>
      </Autocomplete.Group>
      <Autocomplete.Separator />
      <Opt value="Fig" disabled>
        Fig
      </Opt>
      <Autocomplete.Empty>No fruit found</Autocomplete.Empty>
    </Fruits>
  );
}

const first = (part: string): Element => {
  const found = document.querySelector(`.${classes[part]}`);
  if (found === null) throw new Error(`No element for the part ${part}.`);
  return found;
};

describe('Autocomplete rendered contract', () => {
  it('emits only the data-* the meta declares on every part', async () => {
    const user = userEvent.setup();
    render(<AllParts />);
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    const results = undeclaredData(classes, autocompleteMeta.dataAttrs);
    for (const { part, found, undeclared } of results) {
      if (found > 0) expect(undeclared, part).toEqual([]);
    }
    const foundParts = results.filter((entry) => entry.found > 0).map((entry) => entry.part);
    expect(foundParts).toEqual(expect.arrayContaining(['input', 'clear', 'content', 'option', 'optionGroup']));
  });

  it('renders the default element of each part the meta names', async () => {
    const user = userEvent.setup();
    render(<AllParts />);
    await user.click(input());
    await screen.findByRole('listbox');
    await user.keyboard('zzz');
    const empty = first('empty');
    for (const [part, tag] of Object.entries(autocompleteMeta.defaultElements ?? {})) {
      if (part === 'empty') expect(empty.localName, part).toBe(tag);
    }
    await user.clear(input());
    await user.keyboard('{ArrowDown}');
    for (const [part, tag] of Object.entries(autocompleteMeta.defaultElements ?? {})) {
      if (part !== 'empty') expect(first(part).localName, part).toBe(tag);
    }
  });

  it('puts the side and the alignment of the list on the content', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(input());
    const list = await screen.findByRole('listbox');
    expect(list.getAttribute('data-side')).toBe('bottom');
    expect(list.getAttribute('data-align')).toBe('start');
  });
});

describe('Autocomplete keys', () => {
  it('closes by Shift+Tab without choosing', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.tab({ shift: true });
    await gone();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  const textKeys = ['Home', 'End', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Backspace', 'Delete'] as const;

  it.each(textKeys)('never takes %s, closed or open', async (key) => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    const closed = fireEvent.keyDown(input(), { key });
    expect(closed).toBe(true);
    expect(input().getAttribute('aria-expanded')).toBe('false');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await screen.findByRole('listbox');
    const before = active();
    const open = fireEvent.keyDown(input(), { key });
    expect(open).toBe(true);
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(active()).toBe(before);
  });
});
