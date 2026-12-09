import { describe, expect, it } from 'vitest';
import { dateContext, harness, lastValue, timeContext } from './helpers';

const types = (h: ReturnType<typeof harness>): string => h.segments.map((segment) => segment.type).join(' ');

describe('segments follow the locale (criterion 1)', () => {
  it.each([
    ['en-US', 'month literal day literal year', 'mm|/|dd|/|yyyy'],
    ['de-DE', 'day literal month literal year', 'dd|.|mm|.|yyyy'],
    ['fr-FR', 'day literal month literal year', 'dd|/|mm|/|yyyy'],
  ])('the Date field in %s', (locale, order, text) => {
    const h = harness(dateContext({ locale }));
    expect(types(h)).toBe(order);
    expect(h.text).toBe(text);
  });

  it('shows the Persian calendar and digits in fa-IR; the value stays Gregorian', () => {
    const value = new Date(2026, 11, 5);
    const h = harness(dateContext({ locale: 'fa-IR', value }));
    expect(types(h)).toBe('year literal month literal day');
    expect(h.text).toBe('۱۴۰۵|/|۹|/|۱۴');
    expect(h.state.value).toEqual(value);
  });

  it('writes a Gregorian value for what was typed in the Persian calendar', () => {
    const h = harness(dateContext({ locale: 'fa-IR' }));
    h.focus('year');
    h.type('year', '۱۴۰۵');
    h.type('month', '9');
    h.type('day', '14');
    const date = lastValue(h);
    expect([date.getFullYear(), date.getMonth() + 1, date.getDate()]).toEqual([2026, 12, 5]);
  });

  it.each([
    ['en-US', undefined, 'hour literal minute literal dayPeriod'],
    ['de-DE', undefined, 'hour literal minute'],
    ['en-US', 24, 'hour literal minute'],
    ['de-DE', 12, 'hour literal minute literal dayPeriod'],
  ] as const)('the Time field in %s with hour cycle %s', (locale, hourCycle, order) => {
    expect(types(harness(timeContext({ locale, hourCycle })))).toBe(order);
  });

  it('granularity adds or removes the minute and the second', () => {
    expect(types(harness(timeContext({ locale: 'en-GB', granularity: 'hour' })))).toBe('hour');
    expect(types(harness(timeContext({ locale: 'de-DE', granularity: 'second' })))).toBe(
      'hour literal minute literal second',
    );
  });

  it('shows the label text of an empty unit and the locale AM text for an empty day period', () => {
    expect(harness(timeContext()).text).toBe('––|:|––| |AM');
    expect(harness(dateContext({ labels: { yearPlaceholder: 'jjjj' } })).text).toBe('mm|/|dd|/|jjjj');
  });
});

describe('segment ids (criterion 21)', () => {
  it('gives every segment of an en-US date a different id, literals counted from 1', () => {
    const ids = harness(dateContext()).segments.map((segment) => segment.id);
    expect(ids).toEqual(['f-month', 'f-literal-1', 'f-day', 'f-literal-2', 'f-year']);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('writes the white space of a literal as a normal space', () => {
    const literals = harness(timeContext()).segments.filter((segment) => segment.type === 'literal');
    expect(literals.map((segment) => segment.id)).toEqual(['f-literal-1', 'f-literal-2']);
    expect(literals[1]?.text).toBe(' ');
    expect(literals[1]?.text.charCodeAt(0)).toBe(32);
  });

  it('builds the ids from the author id, then the control id of a field, then the generated id', () => {
    const field = { ids: { control: 'ff-control', feedback: 'x', label: 'ff-label' } };
    expect(harness(dateContext({ id: 'mine', field })).segments[0]?.id).toBe('mine-month');
    expect(harness(dateContext({ field })).segments[0]?.id).toBe('ff-control-month');
    expect(harness(dateContext({})).segments[0]?.id).toBe('f-month');
  });
});
