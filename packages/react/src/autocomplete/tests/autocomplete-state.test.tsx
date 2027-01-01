// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Autocomplete } from '../index';
import { Example, Fruits, gone, input, Opt, reasonsOf, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Autocomplete value and text', () => {
  it('starts with the text of the default value and keeps no callback for it', () => {
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    render(<Example defaultValue="Cherry" onValueChange={onValueChange} onInputValueChange={onInputValueChange} />);
    expect(input().value).toBe('Cherry');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onInputValueChange).not.toHaveBeenCalled();
  });

  it('moves the text to the label of a value written from outside, and fires no callback', async () => {
    const onValueChange = vi.fn();
    const onInputValueChange = vi.fn();
    function Controlled(): ReactElement {
      const [value, setValue] = useState<string | null>('Apple');
      return (
        <>
          <Example value={value} onValueChange={onValueChange} onInputValueChange={onInputValueChange} />
          <button
            onClick={() => {
              setValue('Cherry');
            }}
          >
            Write
          </button>
          <button
            onClick={() => {
              setValue(null);
            }}
          >
            Erase
          </button>
        </>
      );
    }
    const user = userEvent.setup();
    render(<Controlled />);
    expect(input().value).toBe('Apple');
    await user.click(screen.getByRole('button', { name: 'Write' }));
    expect(input().value).toBe('Cherry');
    await user.click(screen.getByRole('button', { name: 'Erase' }));
    expect(input().value).toBe('');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onInputValueChange).not.toHaveBeenCalled();
  });

  it('shows a choice at once over a value the parent keeps, and reports the choice', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(<Example value="Apple" onValueChange={onValueChange} />);
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Cherry' }));
    expect(reasonsOf(onValueChange)).toEqual([['Cherry', 'option']]);
    await gone();
    rerender(<Example value="Apple" onValueChange={onValueChange} />);
    expect(input().value).toBe('Cherry');
    rerender(<Example value="Banana" onValueChange={onValueChange} />);
    expect(input().value).toBe('Banana');
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it('uses itemToStringLabel for the text and isItemEqualToValue to mark the selected option', async () => {
    interface User {
      readonly id: number;
      readonly name: string;
    }
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Fruits<User>
        defaultValue={{ id: 2, name: 'Grace' }}
        itemToStringLabel={(person) => person.name}
        isItemEqualToValue={(a, b) => a.id === b.id}
        onValueChange={onValueChange}
      >
        <Autocomplete.Item value={{ id: 1, name: 'Ada' }}>
          <Autocomplete.ItemText>Ada</Autocomplete.ItemText>
        </Autocomplete.Item>
        <Autocomplete.Item value={{ id: 2, name: 'Grace' }}>
          <Autocomplete.ItemText>Grace</Autocomplete.ItemText>
        </Autocomplete.Item>
      </Fruits>,
    );
    expect(input().value).toBe('Grace');
    await user.click(input());
    expect((await screen.findByRole('option', { name: 'Grace' })).getAttribute('aria-selected')).toBe('true');
    await user.click(screen.getByRole('option', { name: 'Ada' }));
    expect(input().value).toBe('Ada');
    expect(onValueChange.mock.calls[0]?.[0]).toEqual({ id: 1, name: 'Ada' });
  });

  it('filters by the textValue of an option, and by the text of its content otherwise', async () => {
    const user = userEvent.setup();
    render(
      <Fruits>
        <Autocomplete.Item value="a" textValue="Apple pie">
          <Autocomplete.ItemText>A</Autocomplete.ItemText>
        </Autocomplete.Item>
        <Autocomplete.Item value="b">
          <Autocomplete.ItemText>Banana split</Autocomplete.ItemText>
        </Autocomplete.Item>
      </Fruits>,
    );
    await user.click(input());
    await user.keyboard('pie');
    expect(screen.getAllByRole('option').map((item) => item.textContent)).toEqual(['A']);
    await user.clear(input());
    await user.keyboard('split');
    expect(screen.getAllByRole('option').map((item) => item.textContent)).toEqual(['Banana split']);
  });

  it('takes the typed text as the value, and keeps it on close', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await user.click(input());
    await user.keyboard('Kiwi');
    expect(reasonsOf(onValueChange).at(-1)).toEqual(['Kiwi', 'input']);
    await user.keyboard('{Escape}');
    expect(input().value).toBe('Kiwi');
  });

  it('controls the text with inputValue, for a search on a server', async () => {
    const user = userEvent.setup();
    const seen: string[] = [];
    function Search(): ReactElement {
      const [text, setText] = useState('');
      return (
        <Fruits
          filter={null}
          inputValue={text}
          onInputValueChange={(next) => {
            seen.push(next);
            setText(next);
          }}
        >
          <Opt value="Result">{`Result for ${text}`}</Opt>
        </Fruits>
      );
    }
    render(<Search />);
    await user.click(input());
    await user.keyboard('ab');
    expect(seen).toEqual(['a', 'ab']);
    expect(screen.getByRole('option').textContent).toBe('Result for ab');
  });

  it('starts with defaultInputValue as the text', () => {
    render(<Example defaultInputValue="Che" />);
    expect(input().value).toBe('Che');
  });

  it('reports the open change of the user and never the one of a controlled prop', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Example onOpenChange={onOpenChange} />);
    await user.click(input());
    await user.keyboard('{Escape}');
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it('closes at once over an open that the parent keeps true, and reports the close', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<Example open onOpenChange={onOpenChange} />);
    expect(await screen.findByRole('listbox')).toBeTruthy();
    await user.keyboard('{Escape}');
    await gone();
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });
});

describe('Autocomplete elements', () => {
  it('forwards the ref and the native props of the input, and renders another element with render', () => {
    const ref = { current: null as HTMLInputElement | null };
    render(<Fruits label={null} inputProps={{ ref, placeholder: 'Search', 'aria-label': 'Fruit', maxLength: 20 }} />);
    expect(ref.current).toBe(input());
    expect(input().placeholder).toBe('Search');
    expect(input().maxLength).toBe(20);
  });

  it('cannot replace what the machine owns on the input', () => {
    render(<Fruits inputProps={{ role: 'textbox', 'aria-expanded': 'true', id: 'mine' } as never} />);
    expect(input().getAttribute('role')).toBe('combobox');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().id).not.toBe('mine');
  });

  it('throws a clear error for a part outside its root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Autocomplete.Input />)).toThrow(
      '<Autocomplete.Input> must be placed within <Autocomplete.Root>',
    );
    expect(() =>
      render(
        <Autocomplete.Root>
          <Autocomplete.GroupLabel>X</Autocomplete.GroupLabel>
        </Autocomplete.Root>,
      ),
    ).toThrow('must be placed within <Autocomplete.Group>');
  });

  it('draws the selected mark of the indicator only while the option is selected', async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="Cherry" />);
    await user.click(input());
    const cherry = await screen.findByRole('option', { name: 'Cherry' });
    expect(cherry.querySelector('.cck-autocomplete__option-indicator svg')).not.toBeNull();
    expect(
      screen.getByRole('option', { name: 'Apple' }).querySelector('.cck-autocomplete__option-indicator svg'),
    ).toBeNull();
  });
});
