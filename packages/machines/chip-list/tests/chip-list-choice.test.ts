import { describe, expect, it } from 'vitest';
import { toggleChipListChoice, type ChipListEntry } from '../index';

const apple = { value: 'Apple' };

describe('toggleChipListChoice', () => {
  it.each<[string, readonly ChipListEntry[], string, number | undefined, readonly ChipListEntry[], 'add' | 'remove']>([
    ['adds a choice that is not there at the end', ['Kiwi'], 'Apple', undefined, ['Kiwi', 'Apple'], 'add'],
    ['adds to an empty list', [], 'Apple', undefined, ['Apple'], 'add'],
    ['adds up to max', ['a', 'b'], 'Apple', 3, ['a', 'b', 'Apple'], 'add'],
    ['removes a string entry', ['Kiwi', 'Apple'], 'Apple', undefined, ['Kiwi'], 'remove'],
    ['removes an item object by its value', [apple, 'Kiwi'], 'Apple', undefined, ['Kiwi'], 'remove'],
    ['removes while the list is full', ['a', 'Apple', 'b'], 'Apple', 3, ['a', 'b'], 'remove'],
  ])('%s', (_name, value, choice, max, expected, reason) => {
    expect(toggleChipListChoice(value, choice, max)).toEqual({ value: expected, reason });
  });

  it('adds the choice as a string next to item objects', () => {
    expect(toggleChipListChoice([{ value: 'Kiwi', removable: false }], 'Apple').value).toEqual([
      { value: 'Kiwi', removable: false },
      'Apple',
    ]);
  });

  it.each<[string, readonly ChipListEntry[], string, number | undefined, 'add' | 'remove']>([
    ['a full list adds nothing', ['a', 'b'], 'Apple', 2, 'add'],
    ['a list above max adds nothing', ['a', 'b', 'c'], 'Apple', 2, 'add'],
    ['an empty choice adds nothing', ['a'], '', undefined, 'add'],
    ['a locked entry stays', [{ value: 'Apple', removable: false }], 'Apple', undefined, 'remove'],
    ['a disabled entry stays', [{ value: 'Apple', disabled: true }], 'Apple', undefined, 'remove'],
  ])('returns the same list when %s', (_name, value, choice, max, reason) => {
    const result = toggleChipListChoice(value, choice, max);
    expect(result.value).toBe(value);
    expect(result.reason).toBe(reason);
  });

  it('never changes the list it gets', () => {
    const value = Object.freeze(['Apple', 'Kiwi']);
    expect(toggleChipListChoice(value, 'Apple').value).toEqual(['Kiwi']);
    expect(toggleChipListChoice(value, 'Banana').value).toEqual(['Apple', 'Kiwi', 'Banana']);
    expect(value).toEqual(['Apple', 'Kiwi']);
  });

  it('keeps the item type of the list', () => {
    const items: readonly { value: string; removable?: boolean }[] = [{ value: 'Apple' }];
    const result = toggleChipListChoice(items, 'Kiwi');
    expect(result.value).toEqual([{ value: 'Apple' }, 'Kiwi']);
  });
});
