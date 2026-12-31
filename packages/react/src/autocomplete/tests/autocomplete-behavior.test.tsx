// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from '../../dialog';
import { active, Example, gone, input, must, option, reasonsOf, shown, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Autocomplete opening', () => {
  it('opens by a press, typing and ArrowDown, ArrowUp and Alt+ArrowDown, but not by focus', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    expect(input()).toBe(document.activeElement);
    expect(screen.queryByRole('listbox')).toBeNull();
    await user.keyboard('{ArrowDown}');
    expect(await screen.findByRole('listbox')).toBeTruthy();
    expect(input().getAttribute('aria-expanded')).toBe('true');
    await user.keyboard('{Escape}');
    await gone();
    await user.keyboard('{ArrowUp}');
    expect(await screen.findByRole('listbox')).toBeTruthy();
    await user.keyboard('{Escape}');
    await gone();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(await screen.findByRole('listbox')).toBeTruthy();
    expect(input().getAttribute('aria-activedescendant')).toBeNull();
    await user.keyboard('{Escape}');
    await gone();
    await user.keyboard('a');
    expect(await screen.findByRole('listbox')).toBeTruthy();
  });

  it('opens by a press on the input and stays open by a second press', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(input());
    expect(await screen.findByRole('listbox')).toBeTruthy();
    await user.click(input());
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(shown()).toEqual(['Apple', 'Banana', 'Cherry', 'Apricot']);
  });

  it('never opens while disabled or read-only', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Example disabled />);
    await user.click(input());
    expect(screen.queryByRole('listbox')).toBeNull();
    rerender(<Example readOnly />);
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input().hasAttribute('readonly')).toBe(true);
  });

  it('opens by default with defaultOpen and reports the open state of a controlled prop', async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Example defaultOpen />);
    expect(await screen.findByRole('listbox')).toBeTruthy();
    rerender(<Example open={false} onOpenChange={onOpenChange} />);
    await gone();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe('Autocomplete filter', () => {
  it('shows the options whose text contains the trimmed, case-insensitive text, and hides the rest', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(input());
    await user.keyboard(' ap ');
    expect(shown().filter((name) => name !== '')).toEqual(['Apple', 'Apricot']);
    await user.clear(input());
    await user.keyboard('CH');
    expect(shown()).toEqual(['Cherry']);
    await user.clear(input());
    await user.keyboard('zz');
    expect(shown()).toEqual([]);
  });

  it('shows every option again after a press opens a list that was typed in before', async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="Cherry" />);
    expect(input().value).toBe('Cherry');
    await user.click(input());
    expect(shown()).toEqual(['Apple', 'Banana', 'Cherry', 'Apricot']);
  });

  it('shows every rendered option when the filter is off', async () => {
    const user = userEvent.setup();
    render(<Example filter={null} />);
    await user.click(input());
    await user.keyboard('zz');
    expect(shown()).toEqual(['Apple', 'Banana', 'Cherry', 'Apricot']);
  });

  it('hides the list when nothing is visible and there is no empty part, and shows the empty text with one', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Example empty={false} />);
    await user.click(input());
    await user.keyboard('zz');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector<HTMLElement>('[role="listbox"]')?.hidden).toBe(true);
    unmount();
    render(<Example />);
    await user.click(input());
    await user.keyboard('zz');
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('No fruit found');
    await user.clear(input());
    expect(screen.getByRole('status').textContent).toBe('');
  });
});

describe('Autocomplete keyboard and choice', () => {
  it('moves the highlight over enabled visible options without wrapping, and Enter chooses', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await user.click(input());
    expect(active()).toBe('');
    await user.keyboard('{ArrowDown}');
    expect(active()).toBe('Apple');
    await user.keyboard('{ArrowDown}');
    expect(active()).toBe('Cherry');
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(active()).toBe('Apricot');
    await user.keyboard('{ArrowUp}');
    expect(active()).toBe('Cherry');
    await user.keyboard('{Enter}');
    expect(input().value).toBe('Cherry');
    expect(reasonsOf(onValueChange)).toEqual([['Cherry', 'option']]);
    await gone();
  });

  it('leaves Enter to the browser while nothing is highlighted, so a form submits', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    render(
      <form onSubmit={onSubmit}>
        <Example />
        <button type="submit">Send</button>
      </form>,
    );
    await user.click(input());
    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('opens on the selected option with ArrowDown and on the last enabled one with ArrowUp', async () => {
    const user = userEvent.setup();
    render(<Example defaultValue="Cherry" />);
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(active()).toBe('Cherry');
    await user.keyboard('{Escape}');
    await gone();
    cleanup();
    render(<Example />);
    await user.tab();
    await user.keyboard('{ArrowUp}');
    expect(active()).toBe('Apricot');
  });

  it('chooses an option by a press, keeps the focus in the input, closes and sets the text to its label', async () => {
    const user = userEvent.setup();
    const onInputValueChange = vi.fn();
    render(<Example onInputValueChange={onInputValueChange} />);
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Apricot' }));
    expect(input().value).toBe('Apricot');
    expect(document.activeElement).toBe(input());
    await gone();
    expect(onInputValueChange).toHaveBeenCalledWith('Apricot');
  });

  it('never chooses a disabled option', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example onValueChange={onValueChange} />);
    await user.click(input());
    await user.click(option('Banana'));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('highlights on a pointer move', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(input());
    await user.hover(option('Cherry'));
    expect(active()).toBe('Cherry');
    expect(option('Cherry').hasAttribute('data-highlighted')).toBe(true);
  });

  it('highlights the first enabled visible option after the list opens and after each text change with auto highlight', async () => {
    const user = userEvent.setup();
    render(<Example autoHighlight />);
    await user.click(input());
    expect(active()).toBe('Apple');
    await user.keyboard('ch');
    expect(active()).toBe('Cherry');
    await user.clear(input());
    await user.keyboard('ba');
    expect(active()).toBe('');
  });

  it('closes by Alt+ArrowUp and by Tab without choosing, and Escape on a closed input is left alone', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <Example onValueChange={onValueChange} />
      </div>,
    );
    await user.tab();
    await user.keyboard('{Escape}');
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await gone();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await user.tab();
    await gone();
    expect(document.activeElement?.id).toBe('after');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('ignores the keys of a composing input', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(input());
    const keydown = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
      isComposing: true,
    });
    input().dispatchEvent(keydown);
    expect(keydown.defaultPrevented).toBe(false);
    expect(active()).toBe('');
  });

  it('closes the list and not the modal dialog around it on Escape, and a choice keeps the dialog open', async () => {
    const user = userEvent.setup();
    render(
      <Dialog.Root>
        <Dialog.Trigger>Order</Dialog.Trigger>
        <Dialog.Content aria-label="Order">
          <Example />
          <Dialog.Close>Cancel</Dialog.Close>
        </Dialog.Content>
      </Dialog.Root>,
    );
    await user.click(screen.getByRole('button', { name: 'Order' }));
    const dialog = await waitFor(() => {
      const found = document.querySelector('dialog[open]');
      if (!found) throw new Error('The dialog is not open yet.');
      return found;
    });
    await user.click(input());
    const list = await screen.findByRole('listbox');
    expect(dialog.contains(list)).toBe(true);
    await user.keyboard('{Escape}');
    await gone();
    expect(document.querySelector('dialog[open]')).toBe(dialog);
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Cherry' }));
    await gone();
    expect(input().value).toBe('Cherry');
    expect(document.querySelector('dialog[open]')).toBe(dialog);
  });
});

describe('Autocomplete closing without a choice', () => {
  const closes: readonly (readonly [string, (user: ReturnType<typeof userEvent.setup>) => Promise<void>])[] = [
    ['Escape', (user) => user.keyboard('{Escape}')],
    ['Tab', (user) => user.tab()],
    ['an outside press', (user) => user.click(must(document.getElementById('outside')))],
    ['a blur', (user) => user.click(must(document.getElementById('after')))],
    ['Alt+ArrowUp', (user) => user.keyboard('{Alt>}{ArrowUp}{/Alt}')],
  ];

  it.each(closes)('single with requireSelection gives null once and keeps the text on %s', async (_name, close) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example defaultValue="Cherry" requireSelection onValueChange={onValueChange} />);
    await user.click(input());
    await user.keyboard('xy');
    expect(input().value).toBe('Cherryxy');
    await close(user);
    await gone();
    expect(input().value).toBe('Cherryxy');
    expect(reasonsOf(onValueChange)).toEqual([[null, 'input']]);
  });

  it.each(closes)('single keeps the text and the value on %s', async (_name, close) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example defaultValue="Cherry" onValueChange={onValueChange} />);
    await user.click(input());
    await user.keyboard('xy');
    await close(user);
    await gone();
    expect(input().value).toBe('Cherryxy');
    expect(reasonsOf(onValueChange).at(-1)).toEqual(['Cherryxy', 'input']);
  });

  it.each(closes)(
    'multiple with requireSelection keeps the value, and the text except on Escape, on %s',
    async (name, close) => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Example multiple requireSelection defaultValue={['Cherry']} onValueChange={onValueChange} />);
      await user.click(input());
      await user.keyboard('xy');
      await close(user);
      await gone();
      expect(input().value).toBe(name === 'Escape' || name === 'Alt+ArrowUp' ? '' : 'xy');
      expect(onValueChange).not.toHaveBeenCalled();
    },
  );

  it('sets the value to null when the user empties the text of a single value', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example defaultValue="Cherry" onValueChange={onValueChange} />);
    await user.click(input());
    await user.clear(input());
    expect(reasonsOf(onValueChange)).toEqual([[null, 'input']]);
  });

  it('keeps the array of a multiple value when the user empties the text', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example multiple defaultValue={['Cherry']} onValueChange={onValueChange} />);
    await user.click(input());
    await user.keyboard('a');
    await user.clear(input());
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('Autocomplete multiple', () => {
  it('toggles an option, empties the text and the query, and stays open and highlighted', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example multiple onValueChange={onValueChange} />);
    await user.click(input());
    await user.keyboard('ap');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(input().value).toBe('');
    expect(screen.getByRole('listbox').hasAttribute('hidden')).toBe(false);
    expect(shown()).toEqual(['Apple', 'Banana', 'Cherry', 'Apricot']);
    expect(active()).toBe('Apple');
    expect(option('Apple').getAttribute('aria-selected')).toBe('true');
    await user.keyboard('{Enter}');
    expect(reasonsOf(onValueChange)).toEqual([
      [['Apple'], 'option'],
      [[], 'option'],
    ]);
    expect(option('Apple').getAttribute('aria-selected')).toBe('false');
    expect(screen.getByRole('listbox').getAttribute('aria-multiselectable')).toBe('true');
  });
});

describe('Autocomplete clear part', () => {
  it('empties the value and the text, moves the focus to the input and leaves the list as it is', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example clear defaultValue="Cherry" onValueChange={onValueChange} />);
    const clear = screen.getByRole('button', { name: 'Clear' });
    expect(clear.hasAttribute('hidden')).toBe(false);
    await user.click(clear);
    expect(input().value).toBe('');
    expect(document.activeElement).toBe(input());
    expect(reasonsOf(onValueChange)).toEqual([[null, 'clear']]);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(clear.hasAttribute('hidden')).toBe(true);
  });

  it('is hidden with nothing to clear, and shows again while there is text', async () => {
    const user = userEvent.setup();
    render(<Example clear />);
    const clear = must(document.querySelector<HTMLButtonElement>('.cck-autocomplete__clear'));
    expect(clear.hasAttribute('hidden')).toBe(true);
    await user.click(input());
    await user.keyboard('a');
    expect(clear.hasAttribute('hidden')).toBe(false);
    await user.click(clear);
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(input().value).toBe('');
  });

  it('clears a multiple value to an empty list', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Example clear multiple defaultValue={['Apple', 'Cherry']} onValueChange={onValueChange} />);
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(reasonsOf(onValueChange)).toEqual([[[], 'clear']]);
  });
});
