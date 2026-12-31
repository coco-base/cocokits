// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  active,
  autocompleteView,
  fruits,
  gone,
  input,
  mountView,
  must,
  option,
  optionNamed,
  record,
  shown,
  stubOverlayBrowser,
} from './fixtures';

beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Autocomplete opening', () => {
  it('opens by a press, typing and ArrowDown, ArrowUp and Alt+ArrowDown, but not by focus', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView());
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
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView());
    await user.click(input());
    expect(await screen.findByRole('listbox')).toBeTruthy();
    await user.click(input());
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(shown()).toEqual(['Apple', 'Banana', 'Cherry', 'Apricot']);
  });

  it('never opens while disabled or read-only', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView({ disabled: true }));
    await user.click(input());
    expect(screen.queryByRole('listbox')).toBeNull();
    cleanup();
    mountView(autocompleteView({ readonly: true }));
    await user.click(input());
    await user.keyboard('{ArrowDown}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input().hasAttribute('readonly')).toBe(true);
  });

  it('starts open with defaultOpen and does not report an open state that the parent sets', async () => {
    const recorder = record();
    mountView(autocompleteView({ defaultOpen: true, ...recorder.props }));
    expect(await screen.findByRole('listbox')).toBeTruthy();
    expect(recorder.opens).toEqual([]);
    cleanup();
    mountView(autocompleteView({ open: false, ...recorder.props }));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(recorder.opens).toEqual([]);
  });

  it('reports the open state the user changes', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView(recorder.props));
    await user.click(input());
    await user.keyboard('{Escape}');
    await gone();
    expect(recorder.opens).toEqual([true, false]);
  });
});

describe('Autocomplete filter', () => {
  it('shows the options whose text contains the trimmed, case-insensitive text, and hides the rest', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView());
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
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView({ defaultValue: 'Cherry' }));
    expect(input().value).toBe('Cherry');
    await user.click(input());
    expect(shown()).toEqual(['Apple', 'Banana', 'Cherry', 'Apricot']);
  });

  it('shows every rendered option when the filter is off', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView({ ignoreFilter: true }));
    await user.click(input());
    await user.keyboard('zz');
    expect(shown()).toEqual(['Apple', 'Banana', 'Cherry', 'Apricot']);
  });

  it('hides the list when nothing is visible and there is no empty part, and shows the empty text with one', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView({}, { empty: false }));
    await user.click(input());
    await user.keyboard('zz');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector<HTMLElement>('[role="listbox"]')?.hidden).toBe(true);
    cleanup();
    mountView(autocompleteView());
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
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView(recorder.props));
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
    expect(recorder.values).toEqual(['Cherry']);
    await gone();
  });

  it('leaves Enter to the browser while nothing is highlighted, so a form submits', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSubmit = vi.fn((event: Event) => {
      event.preventDefault();
    });
    mountView(() => h('form', { onSubmit }, [...autocompleteView()(), h('button', { type: 'submit' }, 'Send')]));
    await user.click(input());
    await user.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('opens on the selected option with ArrowDown and on the last enabled one with ArrowUp', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView({ defaultValue: 'Cherry' }));
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(active()).toBe('Cherry');
    await user.keyboard('{Escape}');
    await gone();
    cleanup();
    mountView(autocompleteView());
    await user.tab();
    await user.keyboard('{ArrowUp}');
    expect(active()).toBe('Apricot');
  });

  it('chooses an option by a press, keeps the focus in the input, closes and sets the text to its label', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView({}, { input: { ...recorder.input } }));
    await user.click(input());
    await user.click(await screen.findByRole('option', { name: 'Apricot' }));
    expect(input().value).toBe('Apricot');
    expect(document.activeElement).toBe(input());
    await gone();
    expect(recorder.texts).toEqual(['Apricot']);
  });

  it('never chooses a disabled option', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView(recorder.props));
    await user.click(input());
    await user.click(optionNamed('Banana'));
    expect(recorder.values).toEqual([]);
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('highlights on a pointer move', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView());
    await user.click(input());
    await user.hover(optionNamed('Cherry'));
    expect(active()).toBe('Cherry');
    expect(optionNamed('Cherry').hasAttribute('data-highlighted')).toBe(true);
  });

  it('highlights the first enabled visible option after the list opens and after each text change with auto highlight', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView({ autoHighlight: true }));
    await user.click(input());
    expect(active()).toBe('Apple');
    await user.keyboard('ch');
    expect(active()).toBe('Cherry');
    await user.clear(input());
    await user.keyboard('ba');
    expect(active()).toBe('');
  });

  it('closes by Alt+ArrowUp and by Tab without choosing, and Escape on a closed input is left alone', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    const onKeydown = vi.fn();
    mountView(() => h('div', { onKeydown }, autocompleteView(recorder.props)()));
    await user.tab();
    await user.keyboard('{Escape}');
    expect(onKeydown).toHaveBeenCalledTimes(1);
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await gone();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await user.tab();
    await gone();
    expect(document.activeElement?.id).toBe('after');
    expect(recorder.values).toEqual([]);
  });

  it('closes by Shift+Tab without choosing, and focus moves back', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView(recorder.props));
    await user.click(input());
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(await screen.findByRole('listbox')).toBeTruthy();
    await user.tab({ shift: true });
    await gone();
    expect(document.activeElement).not.toBe(input());
    expect(recorder.values).toEqual([]);
    expect(input().value).toBe('');
  });

  it.each(['{Home}', '{End}', '{ArrowLeft}', '{ArrowRight}', '{PageUp}', '{PageDown}', '{Backspace}', '{Delete}'])(
    'leaves %s to the input, open and closed',
    async (key) => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const seen: KeyboardEvent[] = [];
      const onKeydown = (event: KeyboardEvent): void => {
        seen.push(event);
      };
      mountView(() => h('div', { onKeydown }, autocompleteView()()));
      await user.click(input());
      await user.keyboard('{Escape}');
      await gone();
      await user.keyboard(key);
      expect(screen.queryByRole('listbox')).toBeNull();
      await user.keyboard('{ArrowDown}{ArrowDown}');
      const highlighted = active();
      expect(highlighted).not.toBe('');
      seen.length = 0;
      await user.keyboard(key);
      expect(seen.map((event) => event.defaultPrevented)).toEqual([false]);
      expect(active()).toBe(highlighted);
      expect(screen.queryByRole('listbox')).not.toBeNull();
    },
  );

  it('ignores the keys of a composing input', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView());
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

  it('tells the option that the user chose it, and does not let the author stop the choice', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const onSelect = vi.fn((event: Event) => {
      event.preventDefault();
    });
    mountView(autocompleteView({}, { items: () => [option('Apple', 'Apple', { onSelect }), ...fruits().slice(1)] }));
    await user.click(input());
    await user.click(optionNamed('Apple'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]).toMatchObject({ detail: { value: 'Apple' } });
    expect(input().value).toBe('Apple');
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
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView({ defaultValue: 'Cherry', requireSelection: true, ...recorder.props }));
    await user.click(input());
    await user.keyboard('xy');
    expect(input().value).toBe('Cherryxy');
    await close(user);
    await gone();
    expect(input().value).toBe('Cherryxy');
    expect(recorder.values).toEqual([null]);
  });

  it.each(closes)('single keeps the text and the value on %s', async (_name, close) => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView({ defaultValue: 'Cherry', ...recorder.props }));
    await user.click(input());
    await user.keyboard('xy');
    await close(user);
    await gone();
    expect(input().value).toBe('Cherryxy');
    expect(recorder.values.at(-1)).toBe('Cherryxy');
  });

  it.each(closes)(
    'multiple with requireSelection keeps the value, and the text except on Escape, on %s',
    async (name, close) => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const recorder = record();
      mountView(
        autocompleteView({ multiple: true, requireSelection: true, defaultValue: ['Cherry'], ...recorder.props }),
      );
      await user.click(input());
      await user.keyboard('xy');
      await close(user);
      await gone();
      expect(input().value).toBe(name === 'Escape' || name === 'Alt+ArrowUp' ? '' : 'xy');
      expect(recorder.values).toEqual([]);
    },
  );

  it('sets the value to null when the user empties the text of a single value', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView({ defaultValue: 'Cherry', ...recorder.props }));
    await user.click(input());
    await user.clear(input());
    expect(recorder.values).toEqual([null]);
  });

  it('keeps the array of a multiple value when the user empties the text', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView({ multiple: true, defaultValue: ['Cherry'], ...recorder.props }));
    await user.click(input());
    await user.keyboard('a');
    await user.clear(input());
    expect(recorder.values).toEqual([]);
  });
});

describe('Autocomplete multiple', () => {
  it('toggles an option, empties the text and the query, and stays open and highlighted', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView({ multiple: true, ...recorder.props }));
    await user.click(input());
    await user.keyboard('ap');
    await user.keyboard('{ArrowDown}{Enter}');
    expect(input().value).toBe('');
    expect(screen.getByRole('listbox').hasAttribute('hidden')).toBe(false);
    expect(shown()).toEqual(['Apple', 'Banana', 'Cherry', 'Apricot']);
    expect(active()).toBe('Apple');
    expect(optionNamed('Apple').getAttribute('aria-selected')).toBe('true');
    await user.keyboard('{Enter}');
    expect(recorder.values).toEqual([['Apple'], []]);
    expect(optionNamed('Apple').getAttribute('aria-selected')).toBe('false');
    expect(screen.getByRole('listbox').getAttribute('aria-multiselectable')).toBe('true');
  });
});

describe('Autocomplete clear part', () => {
  it('empties the value and the text, moves the focus to the input and leaves the list as it is', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(autocompleteView({ defaultValue: 'Cherry', ...recorder.props }, { clear: true }));
    const clear = screen.getByRole('button', { name: 'Clear' });
    expect(clear.hasAttribute('hidden')).toBe(false);
    await user.click(clear);
    expect(input().value).toBe('');
    expect(document.activeElement).toBe(input());
    expect(recorder.values).toEqual([null]);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(clear.hasAttribute('hidden')).toBe(true);
  });

  it('is hidden with nothing to clear, and shows again while there is text', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    mountView(autocompleteView({}, { clear: true }));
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
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const recorder = record();
    mountView(
      autocompleteView({ multiple: true, defaultValue: ['Apple', 'Cherry'], ...recorder.props }, { clear: true }),
    );
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(recorder.values).toEqual([[]]);
  });
});
