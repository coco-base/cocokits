import { describe, expect, it, vi } from 'vitest';
import { getAutocompleteProps, type AutocompleteState } from '../index';
import { burger, carrot, closed, event, items, opened, run } from './fixtures';

const type = (text: string) => ({ type: 'INPUT.CHANGE' as const, value: text, event });

describe('createAutocompleteState', () => {
  it('turns the filter on, empties the query and takes the text of the value', () => {
    const state = closed({ value: 'Cake' });
    expect(state).toMatchObject({ filter: true, query: '', inputValue: 'Cake' });
  });

  it('keeps an inputValue given, switches the filter off and uses itemToStringLabel', () => {
    expect(closed({ value: 'Cake', inputValue: 'ca' }).inputValue).toBe('ca');
    expect(closed({ filter: false }).filter).toBe(false);
    expect(closed({ value: 'x', itemToStringLabel: (v) => v.toUpperCase() }).inputValue).toBe('X');
  });

  it('has no text for a null value and for multiple', () => {
    expect(closed({ value: null }).inputValue).toBe('');
    expect(closed({ multiple: true, value: ['Cake'] }).inputValue).toBe('');
  });
});

describe('open', () => {
  it('opens by press with no highlight and an empty query, so every option shows', () => {
    const state = closed({ value: 'Cake' });
    expect(run(state, { type: 'INPUT.PRESS', event })).toEqual({
      open: { open: true, reason: 'input' },
      query: '',
      highlight: null,
      reveal: false,
    });
  });

  it('leaves an open list open on a press', () => {
    expect(run(opened(), { type: 'INPUT.PRESS', event })).toBeNull();
  });

  it('never opens while disabled or read-only', () => {
    for (const over of [{ disabled: true }, { readOnly: true }]) {
      const state = closed(over);
      expect(run(state, { type: 'INPUT.PRESS', event })).toBeNull();
      expect(run(state, { type: 'INPUT.OPEN', initial: 'none', event })).toBeNull();
      expect(run(state, type('c'))).toBeNull();
    }
  });

  it('opens by an arrow on the selected option, else the first or the last enabled one', () => {
    const first = run(closed(), { type: 'INPUT.OPEN', initial: 'selected-or-first', event });
    expect(first?.highlight).toBe('cake');
    expect(run(closed(), { type: 'INPUT.OPEN', initial: 'selected-or-last', event })?.highlight).toBe('carrot');
    expect(
      run(closed({ value: 'Burger' }), { type: 'INPUT.OPEN', initial: 'selected-or-first', event })?.highlight,
    ).toBe('burger');
    expect(
      run(closed({ value: 'Burger' }), { type: 'INPUT.OPEN', initial: 'selected-or-last', event })?.highlight,
    ).toBe('burger');
  });

  it('opens by Alt+ArrowDown without a highlight', () => {
    expect(run(closed({ value: 'Burger' }), { type: 'INPUT.OPEN', initial: 'none', event })?.highlight).toBeNull();
  });

  it('opens by typing and opens on an arrow with the whole list even when the text is a partial one', () => {
    const typed = run(closed(), type('ca'));
    expect(typed).toMatchObject({ open: { open: true, reason: 'input' }, inputValue: 'ca', query: 'ca' });
    const arrow = run(closed({ inputValue: 'ca' }), { type: 'INPUT.OPEN', initial: 'selected-or-first', event });
    expect(arrow?.query).toBe('');
  });
});

describe('filter (criterion 2)', () => {
  it('shows an option when its text contains the trimmed, case-insensitive query', () => {
    const visible = (text: string): string[] => {
      const parts = getAutocompleteProps(opened({ query: text }), vi.fn());
      return items.filter((item) => parts.option(item).hidden === undefined).map((item) => item.key);
    };
    expect(visible(' ca ')).toEqual(['cake', 'carrot']);
    expect(visible('CA')).toEqual(['cake', 'carrot']);
    expect(visible('qq')).toEqual([]);
    expect(visible('')).toEqual(['cake', 'pizza', 'burger', 'carrot']);
  });

  it('shows every option after a press, whatever the text holds', () => {
    const state = closed({ value: 'Cake', inputValue: 'Cake' });
    const result = run(state, { type: 'INPUT.PRESS', event });
    const parts = getAutocompleteProps({ ...state, open: true, query: result?.query }, vi.fn());
    expect(items.map((item) => parts.option(item).hidden)).toEqual([undefined, undefined, undefined, undefined]);
  });

  it('drops the highlight an option loses when the text hides it', () => {
    expect(run(opened({ highlighted: 'burger' }), type('ca'))?.highlight).toBeNull();
    expect(run(opened({ highlighted: 'cake' }), type('ca'))?.highlight).toBeUndefined();
  });

  it('shows every option with the filter off', () => {
    const state = opened({ filter: false });
    expect(run(state, type('qq'))).toMatchObject({ query: 'qq' });
    expect(run({ ...state, query: 'qq' }, { type: 'OPTION.POINTER_MOVE', key: 'burger', event })).toEqual({
      highlight: 'burger',
    });
  });
});

describe('auto highlight (criterion 7)', () => {
  const withDisabledFirst = [{ key: 'p', value: 'Piqqa', disabled: true }, ...items.slice(0, 1), burger, carrot];
  it('highlights the first enabled visible option after open and after each text change', () => {
    const state = closed({ items: withDisabledFirst, autoHighlight: true });
    expect(run(state, { type: 'INPUT.PRESS', event })?.highlight).toBe('cake');
    expect(run({ ...state, open: true }, type('bu'))?.highlight).toBe('burger');
    expect(run({ ...state, open: true }, type('qq'))?.highlight).toBeNull();
  });

  it('highlights nothing with it off', () => {
    expect(run(closed({ items: withDisabledFirst }), { type: 'INPUT.PRESS', event })?.highlight).toBeNull();
    expect(run(closed({ items: withDisabledFirst }), type('c'))?.highlight).toBeUndefined();
  });
});

describe('choose (criterion 5)', () => {
  it('sets the value and the label text and closes a single one', () => {
    expect(run(opened({ inputValue: 'bu', query: 'bu' }), { type: 'OPTION.CLICK', key: 'burger', event })).toEqual({
      value: 'Burger',
      valueReason: 'option',
      open: { open: false, reason: 'select' },
      highlight: null,
      query: '',
      inputValue: 'Burger',
    });
  });

  it('chooses the highlighted option with Enter, never a disabled or hidden one', () => {
    expect(run(opened({ highlighted: 'cake' }), { type: 'LIST.CHOOSE', event })).toMatchObject({ value: 'Cake' });
    expect(run(opened({ highlighted: 'pizza' }), { type: 'LIST.CHOOSE', event })).toBeNull();
    expect(run(opened(), { type: 'LIST.CHOOSE', event })).toBeNull();
    expect(run(opened({ query: 'qq' }), { type: 'OPTION.CLICK', key: 'cake', event })).toBeNull();
    expect(run(closed(), { type: 'OPTION.CLICK', key: 'cake', event })).toBeNull();
  });

  it('chooses the value already set without a value change but puts its label back', () => {
    const result = run(opened({ value: 'Cake', inputValue: 'ca', query: 'ca' }), {
      type: 'OPTION.CLICK',
      key: 'cake',
      event,
    });
    expect(result).not.toHaveProperty('value');
    expect(result).toMatchObject({ inputValue: 'Cake', open: { open: false, reason: 'select' } });
  });

  it('toggles an option of multiple twice, empties the text and stays open', () => {
    const first = run(opened({ multiple: true, value: [], inputValue: 'ca', query: 'ca' }), {
      type: 'OPTION.CLICK',
      key: 'cake',
      event,
    });
    expect(first).toEqual({ value: ['Cake'], valueReason: 'option', inputValue: '', query: '' });
    const second = run(opened({ multiple: true, value: ['Cake'], highlighted: 'cake' }), {
      type: 'OPTION.CLICK',
      key: 'cake',
      event,
    });
    expect(second?.value).toEqual([]);
    expect(second).not.toHaveProperty('open');
    expect(second).not.toHaveProperty('highlight');
  });

  it('compares values with isItemEqual', () => {
    const state = opened({ value: 'CAKE', isItemEqual: (a, b) => a.toLowerCase() === b.toLowerCase() });
    expect(run(state, { type: 'OPTION.CLICK', key: 'cake', event })).not.toHaveProperty('value');
  });
});

describe('typing and closing (criteria 3 and 4)', () => {
  const CLOSES = [
    { type: 'LIST.DISMISS', reason: 'escape', event },
    { type: 'LIST.DISMISS', reason: 'blur', event },
    { type: 'LIST.DISMISS', reason: 'outside-press', event },
  ] as const;

  it.each<[string, Partial<AutocompleteState>, string]>([
    ['requireSelection, single', { requireSelection: true, value: 'Cake' }, 'Cake'],
    ['default (requireSelection on)', { value: 'Cake' }, 'Cake'],
    ['free text, single', { requireSelection: false, value: 'Cake' }, 'ca'],
    ['multiple', { multiple: true, value: ['Cake'] }, ''],
  ])('close without a choice, %s', (_name, over, text) => {
    const typed = 'ca';
    const state = opened({ ...over, inputValue: typed, query: typed });
    for (const close of CLOSES) {
      const result = run(state, close);
      expect(result?.open).toEqual({ open: false, reason: close.reason });
      expect(result).not.toHaveProperty('value');
      expect(result?.query).toBe('');
      expect(result?.highlight).toBeNull();
      // Free text leaves the text where it is: no inputValue in the transition.
      expect(result?.inputValue ?? typed).toBe(text);
    }
  });

  it.each<[string, Partial<AutocompleteState>]>([
    ['single, requireSelection', { requireSelection: true, value: 'Cake' }],
    ['single, free text', { requireSelection: false, value: 'Cake' }],
    ['multiple', { multiple: true, value: ['Cake'] }],
  ])('keepTextOnClose keeps the text for every close, %s', (_name, over) => {
    const state = opened({ ...over, keepTextOnClose: true, inputValue: 'ca', query: 'ca' });
    for (const close of CLOSES) {
      const result = run(state, close);
      expect(result?.open).toEqual({ open: false, reason: close.reason });
      expect(result).not.toHaveProperty('inputValue');
      expect(result).not.toHaveProperty('value');
      expect(result?.query).toBe('');
    }
  });

  it('keepTextOnClose false or unset keeps the shipped close rule', () => {
    const state = opened({ multiple: true, value: ['Cake'], keepTextOnClose: false, inputValue: 'ca', query: 'ca' });
    expect(run(state, CLOSES[0])?.inputValue).toBe('');
  });

  it('does nothing on a close while closed', () => {
    expect(run(closed(), CLOSES[0])).toBeNull();
  });

  it('changes the text only while requireSelection is on, and empties the value when the text is emptied', () => {
    const state = opened({ value: 'Cake' });
    expect(run(state, type('ca'))).not.toHaveProperty('value');
    expect(run(state, type(''))).toMatchObject({ value: null, valueReason: 'input', inputValue: '' });
    expect(run(opened({ value: null }), type(''))).not.toHaveProperty('value');
  });

  it('makes the typed text the value with requireSelection off', () => {
    const state = opened({ value: 'Cake', requireSelection: false });
    expect(run(state, type('cat'))).toMatchObject({ value: 'cat', valueReason: 'input', inputValue: 'cat' });
    expect(run(state, type(''))).toMatchObject({ value: null, valueReason: 'input' });
    expect(run(opened({ value: 'cat', requireSelection: false }), type('cat'))).not.toHaveProperty('value');
  });

  it('keeps the array of multiple when the text is typed or emptied', () => {
    const state = opened({ multiple: true, value: ['Cake'] });
    expect(run(state, type('b'))).not.toHaveProperty('value');
    expect(run(state, type(''))).not.toHaveProperty('value');
  });
});

describe('clear (criterion 13)', () => {
  it('empties value and text, asks for focus and leaves the open state alone', () => {
    const result = run(opened({ value: 'Cake' }), { type: 'CLEAR.CLICK', event });
    expect(result).toEqual({ value: null, valueReason: 'clear', inputValue: '', query: '', focus: 'input' });
  });

  it('empties the array of multiple and the text of an empty value', () => {
    expect(run(closed({ multiple: true, value: ['Cake'] }), { type: 'CLEAR.CLICK', event })?.value).toEqual([]);
    expect(run(closed({ inputValue: 'ca' }), { type: 'CLEAR.CLICK', event })).not.toHaveProperty('value');
  });

  it('does nothing while disabled or read-only', () => {
    expect(run(closed({ value: 'Cake', readOnly: true }), { type: 'CLEAR.CLICK', event })).toBeNull();
  });
});

describe('highlight', () => {
  it('moves by key and by pointer, never onto a disabled or hidden option', () => {
    expect(run(opened(), { type: 'LIST.MOVE', key: 'burger', event })).toEqual({ highlight: 'burger', reveal: true });
    expect(run(closed(), { type: 'LIST.MOVE', key: 'burger', event })).toBeNull();
    expect(run(opened(), { type: 'OPTION.POINTER_MOVE', key: 'burger', event })).toEqual({ highlight: 'burger' });
    expect(run(opened({ highlighted: 'burger' }), { type: 'OPTION.POINTER_MOVE', key: 'burger', event })).toBeNull();
    expect(run(opened(), { type: 'OPTION.POINTER_MOVE', key: 'pizza', event })).toBeNull();
    expect(run(opened({ query: 'qq' }), { type: 'OPTION.POINTER_MOVE', key: 'cake', event })).toBeNull();
  });
});
