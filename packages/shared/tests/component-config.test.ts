import { describe, expect, it, vi } from 'vitest';
import { mergeComponentConfig } from '../src/index';

interface Config {
  a: string;
  b: string;
  labels?: { x?: string; y?: string };
  itemConfig?: (item: string) => string;
}

const defaults: Config = { a: 'default', b: 'default', labels: { x: 'default', y: 'default' } };
const read = (config: Config) => [config.a, config.b, config.labels?.x, config.labels?.y];

describe('mergeComponentConfig, precedence table', () => {
  it.each([
    { row: 1, levels: [], expected: ['default', 'default', 'default', 'default'] },
    {
      row: 2,
      levels: [{ a: 'instance' }, { a: 'nearest', b: 'nearest' }, { a: 'appNearest', b: 'appNearest' }],
      expected: ['instance', 'nearest', 'default', 'default'],
    },
    {
      row: 3,
      levels: [undefined, { a: 'nearest' }, { a: 'outer', b: 'outer' }, { a: 'appNearest', b: 'appNearest' }],
      expected: ['nearest', 'outer', 'default', 'default'],
    },
    {
      row: 4,
      levels: [{ a: 'appNearest' }, { a: 'appOuter', b: 'appOuter' }],
      expected: ['appNearest', 'appOuter', 'default', 'default'],
    },
    {
      row: 5,
      levels: [
        { labels: { x: 'instance' } },
        { labels: { y: 'nearest' } },
        { labels: { x: 'appNearest', y: 'appNearest' } },
      ],
      expected: ['default', 'default', 'instance', 'nearest'],
    },
    {
      row: 6,
      levels: [{ a: undefined }, { a: 'nearest' }, { a: 'appNearest' }],
      expected: ['nearest', 'default', 'default', 'default'],
    },
  ] as { row: number; levels: (Partial<Config> | undefined)[]; expected: string[] }[])(
    'row $row',
    ({ levels, expected }) => {
      expect(read(mergeComponentConfig(defaults, ...levels))).toEqual(expected);
    },
  );

  it('row 7: a function is replaced as a whole, the highest one is read', () => {
    const f1 = vi.fn(() => 'f1');
    const f2 = vi.fn(() => 'f2');
    const f3 = vi.fn(() => 'f3');
    const merged = mergeComponentConfig(defaults, { itemConfig: f1 }, { itemConfig: f2 }, { itemConfig: f3 });
    expect(merged.itemConfig?.('item')).toBe('f1');
    expect(f1).toHaveBeenCalledWith('item');
    expect(f2).not.toHaveBeenCalled();
    expect(f3).not.toHaveBeenCalled();
  });

  it('replaces an array as a whole', () => {
    const merged = mergeComponentConfig({ list: ['d'] }, { list: ['i1', 'i2'] });
    expect(merged.list).toEqual(['i1', 'i2']);
  });

  it('keeps a label function and an undefined label from a higher level does not hide a lower one', () => {
    const fn = (details: { page: number }) => `Page ${String(details.page)}`;
    const merged = mergeComponentConfig<{ labels: Record<string, unknown> }>(
      { labels: { page: 'Page', next: 'Next' } },
      { labels: { page: fn, next: undefined } },
    );
    expect(merged.labels).toEqual({ page: fn, next: 'Next' });
  });

  it('adds a key that only a level sets', () => {
    expect(mergeComponentConfig<{ a?: string }>({}, { a: 'instance' })).toEqual({ a: 'instance' });
  });

  it('does not mutate any input', () => {
    const level: Partial<Config> = { labels: { x: 'instance' } };
    const own: Config = { ...defaults, labels: { ...defaults.labels } };
    const levelCopy = structuredClone(level);
    const ownCopy = structuredClone(own);
    const merged = mergeComponentConfig(own, level);
    expect(level).toEqual(levelCopy);
    expect(own).toEqual(ownCopy);
    expect(merged).not.toBe(own);
    expect(merged.labels).not.toBe(own.labels);
  });
});
