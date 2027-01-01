import { describe, expect, it, vi } from 'vitest';
import {
  createAutocompleteState,
  getAutocompleteProps,
  transitionAutocomplete,
  type AutocompleteEvent,
  type AutocompleteState,
} from '../index';
import { event, opened, run } from './fixtures';

interface City {
  readonly id: number;
  readonly name: string;
}
const oslo: City = { id: 1, name: 'Oslo' };
const cities = [{ key: 'oslo', value: oslo }];

const leave = { type: 'LIST.DISMISS', reason: 'blur', event } as const;
const typed = (text: string, over: Partial<AutocompleteState> = {}): AutocompleteState =>
  opened({ inputValue: text, query: text, value: over.multiple ? [] : text, typed: [text], ...over });
const city = (over: Partial<AutocompleteState<City>>): AutocompleteState<City> =>
  createAutocompleteState<City>({
    id: 'a1',
    open: true,
    items: cities,
    itemToStringLabel: (value) => value.name,
    itemToStringValue: (value) => String(value.id),
    isItemEqual: (a, b) => a.id === b.id,
    ...over,
  });
const formValues = (state: AutocompleteState<City>): readonly string[] =>
  getAutocompleteProps<City>(state, () => undefined).formInput.values;

describe('leaving with a typed text, single', () => {
  it('keeps the text as the value, which typing has set', () => {
    expect(run(typed('apple'), leave)).toEqual({
      open: { open: false, reason: 'blur' },
      highlight: null,
      query: 'apple',
    });
  });

  it.each(['blur', 'outside-press'] as const)(
    'takes the option with that text without regard to case, %s',
    (reason) => {
      const result = run(typed('bURGER '), { type: 'LIST.DISMISS', reason, event });
      expect(result).toMatchObject({ value: 'Burger', valueReason: 'input', inputValue: 'Burger', typed: [] });
    },
  );

  it('takes no option on Escape, no disabled one, and none when nothing was typed', () => {
    const escape: AutocompleteEvent = { type: 'LIST.DISMISS', reason: 'escape', event };
    expect(run(typed('burger'), escape)).not.toHaveProperty('value');
    expect(run(typed('pizza'), leave)).not.toHaveProperty('value');
    expect(run(typed('burger', { query: '' }), leave)).not.toHaveProperty('value');
  });

  it('takes the option also with requireSelection, and gives null without one, with the text as it is', () => {
    const required = { requireSelection: true, value: 'Cake' };
    expect(run(typed('burger', required), leave)).toMatchObject({ value: 'Burger', inputValue: 'Burger' });
    const escape = { type: 'LIST.DISMISS', reason: 'escape', event } as const;
    for (const close of [leave, escape]) {
      const none = run(typed('bu', required), close);
      expect(none).toMatchObject({ value: null, valueReason: 'input', inputValue: 'bu', open: { open: false } });
    }
    expect(run(typed('burger', required), escape)).toMatchObject({ value: null, inputValue: 'burger' });
    expect(run(typed('  ', required), leave)).toMatchObject({ value: null });
  });

  it('keeps the value with requireSelection when the text is its own text, was not typed, or there is no value', () => {
    const required = { requireSelection: true, value: 'Pie' };
    expect(run(typed('pie', required), leave)).not.toHaveProperty('value');
    expect(run(typed('bu', { ...required, query: '' }), leave)).not.toHaveProperty('value');
    expect(run(typed('bu', { ...required, value: null }), leave)).not.toHaveProperty('value');
  });

  it('finds an option by its label when its value has another text', () => {
    const items = [{ key: 'de', value: 'de', label: 'Germany' }];
    expect(run(typed('germany', { items }), leave)).toMatchObject({ value: 'de' });
  });
});

describe('leaving with a typed text, multiple', () => {
  const many = (text: string, over: Partial<AutocompleteState> = {}): AutocompleteState =>
    typed(text, { multiple: true, typed: [], ...over });

  it('adds the text, or the option with that text, and empties the input', () => {
    expect(run(many(' apple ', { value: ['Cake'] }), leave)).toMatchObject({
      value: ['Cake', 'apple'],
      valueReason: 'input',
      inputValue: '',
      typed: ['apple'],
    });
    expect(run(many('burger'), leave)).toMatchObject({ value: ['Burger'], inputValue: '' });
  });

  it('adds nothing twice, nothing blank, nothing on Escape and no free text with requireSelection', () => {
    expect(run(many('cake', { value: ['Cake'] }), leave)).not.toHaveProperty('value');
    expect(run(many('  '), leave)).not.toHaveProperty('value');
    expect(run(many('apple'), { type: 'LIST.DISMISS', reason: 'escape', event })).not.toHaveProperty('value');
    expect(run(many('apple', { requireSelection: true }), leave)).not.toHaveProperty('value');
    expect(run(many('apple', { keepTextOnClose: true }), leave)).not.toHaveProperty('value');
  });
});

describe('leaving with a typed text, multiple with requireSelection', () => {
  const state = (text: string): AutocompleteState =>
    typed(text, { multiple: true, requireSelection: true, value: ['Cake'] });

  it('keeps the options and a text that names none', () => {
    const next = run(state('plum'), leave);
    expect(next).not.toHaveProperty('value');
    expect(next).not.toHaveProperty('inputValue');
  });

  it('adds the named option, and empties the text then and on Escape', () => {
    expect(run(state('burger'), leave)).toMatchObject({ value: ['Cake', 'Burger'], inputValue: '' });
    expect(run(state('plum'), { type: 'LIST.DISMISS', reason: 'escape', event })).toMatchObject({ inputValue: '' });
  });
});

describe('a typed text among object values', () => {
  it('gives the author functions only values of options', () => {
    const label = vi.fn((value: City) => value.name.toUpperCase());
    const equal = vi.fn((a: City, b: City) => a.name.length === b.name.length);
    const state = city({ value: 'ab' as unknown as City, typed: ['ab'], itemToStringLabel: label, isItemEqual: equal });
    expect(state.inputValue).toBe('ab');
    expect(getAutocompleteProps<City>(state, () => undefined).option(cities[0] as never)['aria-selected']).toBe(
      'false',
    );
    expect(label).not.toHaveBeenCalled();
    expect(equal).not.toHaveBeenCalled();
  });

  it('submits a typed text as it is, and an option by the function', () => {
    expect(formValues(city({ value: 'ab' as unknown as City, typed: ['ab'] }))).toEqual(['ab']);
    expect(formValues(city({ value: oslo }))).toEqual(['1']);
    expect(formValues(city({ multiple: true, value: [oslo, 'ab' as unknown as City], typed: ['ab'] }))).toEqual([
      '1',
      'ab',
    ]);
  });

  it('shows a string from outside as it is when the function gives no text for it', () => {
    const value = 'ab' as unknown as City;
    expect(city({ value }).inputValue).toBe('ab');
    expect(city({ value, itemToStringLabel: (at) => at.name.toUpperCase() }).inputValue).toBe('ab');
  });

  it('turns the typed name of an option into the option', () => {
    const state = city({ value: 'oslo' as unknown as City, typed: ['oslo'], inputValue: 'oslo', query: 'oslo' });
    expect(transitionAutocomplete(state, leave)).toMatchObject({ value: oslo, inputValue: 'Oslo', typed: [] });
  });
});

describe('a close by a lock', () => {
  const lock = { type: 'LIST.DISMISS', reason: 'disabled', event } as const;
  it.each([
    ['single', { value: 'Cake' }],
    ['single, requireSelection', { value: 'Cake', requireSelection: true }],
    ['multiple', { multiple: true }],
    ['multiple, requireSelection', { multiple: true, requireSelection: true }],
  ] as const)('keeps the typed text and the value: %s', (_name, over) => {
    for (const text of ['burger', 'zzz']) {
      const result = run(typed(text, over), lock);
      expect(result).toEqual({ open: { open: false, reason: 'disabled' }, highlight: null, query: text });
    }
  });
});
