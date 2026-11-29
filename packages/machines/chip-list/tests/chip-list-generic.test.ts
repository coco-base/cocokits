import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  addChipListValue,
  removeChipListValue,
  toggleChipListItem,
  type ChipListEntry,
  type ChipListItem,
  type ChipListValue,
} from '../index';

interface Topping extends ChipListItem {
  readonly price: number;
}

describe('ChipListValue', () => {
  it('is the entries the reader gave plus the texts the user types', () => {
    expectTypeOf<ChipListValue>().toEqualTypeOf<readonly string[]>();
    expectTypeOf<ChipListValue<ChipListItem>>().toEqualTypeOf<readonly (ChipListItem | string)[]>();
  });
});

describe('the list functions keep the entry type', () => {
  it('adds a text to a list of strings', () => {
    const list: readonly string[] = ['a'];
    const next = addChipListValue(list, ' b ');
    expectTypeOf(next).toEqualTypeOf<ChipListValue>();
    expect(next).toEqual(['a', 'b']);
  });

  it('adds a text to a list of items: the value may hold the typed string', () => {
    const list: readonly ChipListItem[] = [{ value: 'a' }];
    expectTypeOf(addChipListValue(list, 'b')).toEqualTypeOf<readonly (ChipListItem | string)[]>();
  });

  it('removes from a list and keeps its type', () => {
    const list: readonly string[] = ['a', 'b'];
    expectTypeOf(removeChipListValue(list, 0)).toEqualTypeOf<readonly string[]>();
    const toppings: readonly Topping[] = [{ value: 'x', price: 1 }];
    expectTypeOf(removeChipListValue(toppings, 0)).toEqualTypeOf<readonly Topping[]>();
    expect(removeChipListValue(list, 0)).toEqual(['b']);
  });

  it('toggles an item of a subtype and keeps its extra fields', () => {
    const toppings: readonly Topping[] = [{ value: 'x', price: 2, selected: false }];
    const next = toggleChipListItem(toppings, 0);
    expectTypeOf(next).toEqualTypeOf<readonly Topping[]>();
    expect(next[0]).toEqual({ value: 'x', price: 2, selected: true });
  });

  it('takes a list of the union entry', () => {
    const list: readonly ChipListEntry[] = ['a', { value: 'b', selected: true }];
    expectTypeOf(toggleChipListItem(list, 1)).toEqualTypeOf<readonly ChipListEntry[]>();
  });
});
