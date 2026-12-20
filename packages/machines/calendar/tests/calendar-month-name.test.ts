import { describe, expect, it } from 'vitest';
import { buildLayout } from '../index';
import { def, state } from './helpers';

const names = (locale: string): { text: string; label: string }[] =>
  def(buildLayout(state({ view: 'month', locale })).grids[0])
    .weeks.flat()
    .map(({ text, label }) => ({ text, label }));

const december = (locale: string) => def(names(locale)[11]);

describe('the name of a month cell', () => {
  it('replaces the month with the short text when the long text does not hold it', () => {
    expect(december('en-US').label).toBe('Dec 2026');
    expect(december('de-DE').label).toBe(`${december('de-DE').text} 2026`);
    expect(december('hu-HU').label).toBe(`2026. ${december('hu-HU').text}`);
  });

  it('keeps the long text when it already holds the short month', () => {
    expect(december('ja-JP')).toEqual({ text: '12月', label: '2026年12月' });
    expect(december('zh-CN').label).toBe('2026年12月');
  });

  it('never repeats a word of the visible text', () => {
    for (const locale of ['en-US', 'de-DE', 'hu-HU', 'ja-JP', 'zh-CN'])
      for (const { text, label } of names(locale)) {
        expect(label).toContain(text);
        expect(label.split(text).length - 1).toBe(1);
      }
  });
});
