import { describe, expect, it, vi } from 'vitest';
import { defineAnatomy, defineThemeConfig, resolveItemThemeAttrs } from '../src/index';

const themeConfig = defineThemeConfig({
  name: 'test',
  components: {
    calendar: {
      dayTone: { attrName: 'day-tone', values: ['holiday', 'event'], default: null, partNames: ['day'] },
      size: { attrName: 'size', values: ['sm', 'lg'], default: 'sm', partNames: ['day', 'root'] },
    },
  },
});
const part = { name: 'Part', description: 'A part.' };
const anatomy = defineAnatomy({ block: 'calendar', parts: { root: part, day: part } });
const unthemed = defineAnatomy({ block: 'nothing', parts: { root: part, day: part } });

describe('resolveItemThemeAttrs', () => {
  it('renders a declared value on the item part only', () => {
    expect(resolveItemThemeAttrs(themeConfig, anatomy, 'day', { dayTone: 'holiday' })).toEqual({
      'data-day-tone': 'holiday',
      'data-size': 'sm',
    });
    expect(resolveItemThemeAttrs(themeConfig, anatomy, 'root', { dayTone: 'holiday' })).toEqual({ 'data-size': 'sm' });
  });

  it('drops an undeclared value, reports it and falls back to the next level', () => {
    const report = vi.fn();
    const attrs = resolveItemThemeAttrs(
      themeConfig,
      anatomy,
      'day',
      { dayTone: 'bogus' },
      { dayTone: 'event' },
      {},
      report,
    );
    expect(attrs).toEqual({ 'data-day-tone': 'event', 'data-size': 'sm' });
    expect(report).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledWith('dayTone', 'bogus');
  });

  it('renders nothing for an undeclared value when nothing else sets the option', () => {
    expect(resolveItemThemeAttrs(themeConfig, anatomy, 'day', { dayTone: 'bogus' })).toEqual({ 'data-size': 'sm' });
  });

  it('null removes the option and is not reported', () => {
    const report = vi.fn();
    const attrs = resolveItemThemeAttrs(themeConfig, anatomy, 'day', { size: null }, { dayTone: 'event' }, {}, report);
    expect(attrs).toEqual({ 'data-day-tone': 'event' });
    expect(report).not.toHaveBeenCalled();
  });

  it('renders nothing without a theme entry for the component', () => {
    const report = vi.fn();
    expect(resolveItemThemeAttrs(themeConfig, unthemed, 'day', { dayTone: 'holiday' }, {}, {}, report)).toEqual({});
    expect(report).not.toHaveBeenCalled();
  });

  it('the item value wins over the own value, which wins over the override', () => {
    expect(
      resolveItemThemeAttrs(themeConfig, anatomy, 'day', { size: 'lg' }, { size: 'sm' }, { size: 'sm' }),
    ).toMatchObject({
      'data-size': 'lg',
    });
    expect(resolveItemThemeAttrs(themeConfig, anatomy, 'day', {}, { size: 'lg' }, { size: 'sm' })).toMatchObject({
      'data-size': 'lg',
    });
    expect(resolveItemThemeAttrs(themeConfig, anatomy, 'day', { size: undefined }, {}, { size: 'lg' })).toMatchObject({
      'data-size': 'lg',
    });
  });

  it('ignores an option that does not list the part, without a report', () => {
    const report = vi.fn();
    resolveItemThemeAttrs(themeConfig, anatomy, 'root', { dayTone: 'bogus' }, {}, {}, report);
    expect(report).not.toHaveBeenCalled();
  });

  it('does not mutate its inputs', () => {
    const item = Object.freeze({ dayTone: 'holiday' });
    expect(() =>
      resolveItemThemeAttrs(themeConfig, anatomy, 'day', item, Object.freeze({}), Object.freeze({})),
    ).not.toThrow();
  });
});
