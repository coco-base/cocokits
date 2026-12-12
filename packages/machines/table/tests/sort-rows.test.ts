import { describe, expect, it, vi } from 'vitest';
import { sortRows, type TableSort } from '../index';

interface Row {
  readonly id: string;
  readonly value?: unknown;
}

const ascending: TableSort = { column: 'value', direction: 'ascending' };
const descending: TableSort = { column: 'value', direction: 'descending' };
const ids = (rows: readonly Row[]): string[] => rows.map((row) => row.id);

describe('sortRows', () => {
  it('orders numbers by value, not as text', () => {
    const rows: Row[] = [
      { id: 'a', value: 10 },
      { id: 'b', value: 9 },
      { id: 'c', value: 100 },
    ];
    expect(ids(sortRows(rows, ascending))).toEqual(['b', 'a', 'c']);
    expect(ids(sortRows(rows, descending))).toEqual(['c', 'a', 'b']);
  });

  it('orders dates by time', () => {
    const rows: Row[] = [
      { id: 'a', value: new Date('2026-03-01') },
      { id: 'b', value: new Date('2025-12-31') },
    ];
    expect(ids(sortRows(rows, ascending))).toEqual(['b', 'a']);
  });

  it('orders text with digits as numbers', () => {
    const rows: Row[] = [
      { id: 'a', value: 'item 10' },
      { id: 'b', value: 'item 2' },
      { id: 'c', value: 'Item 1' },
    ];
    expect(ids(sortRows(rows, ascending))).toEqual(['c', 'b', 'a']);
  });

  it('puts null and undefined last in both directions', () => {
    const rows: Row[] = [{ id: 'n', value: null }, { id: 'a', value: 2 }, { id: 'u' }, { id: 'b', value: 1 }];
    expect(ids(sortRows(rows, ascending))).toEqual(['b', 'a', 'n', 'u']);
    expect(ids(sortRows(rows, descending))).toEqual(['a', 'b', 'n', 'u']);
  });

  it('keeps equal rows in their order, in both directions', () => {
    const rows: Row[] = [
      { id: 'a', value: 1 },
      { id: 'b', value: 1 },
      { id: 'c', value: 1 },
    ];
    expect(ids(sortRows(rows, ascending))).toEqual(['a', 'b', 'c']);
    expect(ids(sortRows(rows, descending))).toEqual(['a', 'b', 'c']);
  });

  it('returns a new array and never changes the input', () => {
    const rows: readonly Row[] = Object.freeze([
      { id: 'a', value: 2 },
      { id: 'b', value: 1 },
    ]);
    const result = sortRows(rows, ascending);
    expect(result).not.toBe(rows);
    expect(ids(rows)).toEqual(['a', 'b']);
  });

  it.each([null, undefined])('keeps the order of the rows for the sort value %s', (sort) => {
    const rows: Row[] = [
      { id: 'a', value: 2 },
      { id: 'b', value: 1 },
    ];
    const result = sortRows(rows, sort);
    expect(result).not.toBe(rows);
    expect(ids(result)).toEqual(['a', 'b']);
  });

  it('reads the value with getValue', () => {
    const rows = [
      { id: 'a', nested: { n: 2 } },
      { id: 'b', nested: { n: 1 } },
    ];
    const result = sortRows(
      rows,
      { column: 'n', direction: 'ascending' },
      {
        getValue: (row, column) => (row.nested as Record<string, number>)[column],
      },
    );
    expect(ids(result)).toEqual(['b', 'a']);
  });

  it.each([
    { locale: 'de-DE', expected: ['a', 'z'] },
    { locale: 'sv-SE', expected: ['z', 'a'] },
    { locale: undefined, expected: ['a', 'z'] },
  ])('orders ä and z by the locale $locale', ({ locale, expected }) => {
    const rows: Row[] = [
      { id: 'z', value: 'z' },
      { id: 'a', value: 'ä' },
    ];
    expect(ids(sortRows(rows, ascending, { locale }))).toEqual(expected);
  });

  it('uses en-US when no locale is given', () => {
    const rows: Row[] = [
      { id: 'z', value: 'z' },
      { id: 'a', value: 'ä' },
    ];
    expect(ids(sortRows(rows, ascending))).toEqual(ids(sortRows(rows, ascending, { locale: 'en-US' })));
  });

  it('orders by the compare option, ascending, then applies the direction', () => {
    const rows: Row[] = [
      { id: 'a', value: 'Paid' },
      { id: 'b', value: 'Open' },
      { id: 'c', value: 'Pending' },
    ];
    const order = ['Open', 'Pending', 'Paid'];
    const compare = (x: unknown, y: unknown): number => order.indexOf(String(x)) - order.indexOf(String(y));
    expect(ids(sortRows(rows, ascending, { compare }))).toEqual(['b', 'c', 'a']);
    expect(ids(sortRows(rows, descending, { compare }))).toEqual(['a', 'c', 'b']);
  });

  it('builds no collator at import', async () => {
    const spy = vi.spyOn(Intl, 'Collator');
    vi.resetModules();
    await import('../index');
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
