import { describe, expect, it } from 'vitest';
import { completesSegment, getFieldSegments, type EditableUnit } from '../../date-field';
import { dateContext, harness, hms, timeContext, ymd } from './harness';

/** Text that an input method sends in one piece. */
describe('composed text', () => {
  it('fills the unit and goes on in the next one', () => {
    const h = harness(dateContext({ value: new Date(2026, 11, 4) }));
    expect(h.type('month', '1106').focus).toBe('year');
    expect(ymd(h.state.value)).toBe('2026-11-6');
  });

  it.each(['6', '６', '٦', '६', '六'])('reads the digit %s in every locale', (digit) => {
    const h = harness(dateContext({ value: new Date(2026, 11, 4) }));
    h.type('day', digit);
    expect(ymd(h.state.value)).toBe('2026-12-6');
  });

  it.each([
    ['ko-KR', '오전', '오후'],
    ['ja-JP', '午前', '午後'],
    ['zh-TW', '上午', '下午'],
    ['en-US', 'am', 'PM'],
    ['el', 'π.μ.', 'μ.μ.'],
    ['cs', 'dop.', 'odp.'],
    ['uk', 'дп', 'пп'],
    ['sl', 'dop.', 'pop.'],
    ['ms', 'PG', 'PTG'],
    ['hu', 'de.', 'du.'],
    ['si', 'පෙ.ව.', 'ප.ව.'],
  ])('reads a whole day period: %s', (locale, am, pm) => {
    const h = harness(timeContext({ locale, hourCycle: 12, value: new Date(2026, 11, 4, 9) }));
    h.type('dayPeriod', pm);
    expect(hms(h.state.value)).toBe('21:0:0');
    h.type('dayPeriod', am);
    expect(hms(h.state.value)).toBe('9:0:0');
  });

  it.each([
    ['cs', 'dopoledne', 'odpoledne'],
    ['el', 'πμ', 'μμ'],
    ['en-US', 'a.m.', ' p.m. '],
  ])('reads a day period that is written in another way: %s', (locale, am, pm) => {
    const h = harness(timeContext({ locale, hourCycle: 12, value: new Date(2026, 11, 4, 9) }));
    h.type('dayPeriod', pm);
    expect(hms(h.state.value)).toBe('21:0:0');
    h.type('dayPeriod', am);
    expect(hms(h.state.value)).toBe('9:0:0');
  });

  it('reads the day period behind the numbers', () => {
    const h = harness(timeContext({ hourCycle: 12, value: new Date(2026, 11, 4, 9) }));
    h.type('hour', '745pm');
    expect(hms(h.state.value)).toBe('19:45:0');
  });
});

describe('a letter that both day period texts start with', () => {
  it.each([
    ['hu', 'd', 'u', 'e'],
    ['ms', 'P', 't', 'g'],
    ['ko-KR', '오', '후', '전'],
  ])('sets nothing, and the first letter that differs does: %s', (locale, shared, pm, am) => {
    const h = harness(timeContext({ locale, hourCycle: 12, value: new Date(2026, 11, 4, 9) }));
    const hourAfter = (text: string): string | null => {
      h.type('dayPeriod', text);
      return hms(h.state.value);
    };
    expect(hourAfter(shared)).toBe('9:0:0');
    expect(hourAfter(pm)).toBe('21:0:0');
    expect(hourAfter(shared)).toBe('21:0:0');
    expect(hourAfter(am)).toBe('9:0:0');
  });
});

describe('completesSegment', () => {
  const completes = (unit: EditableUnit, text: string, locale = 'en-US'): boolean => {
    const context = timeContext({ locale, hourCycle: 12, value: new Date(2026, 11, 4, 9) });
    const segment = getFieldSegments(harness(context).state, context).find(({ type }) => type === unit);
    return segment !== undefined && completesSegment(segment, text, context);
  };

  it('answers for the day period whether the text tells AM from PM', () => {
    expect(completes('dayPeriod', 'p')).toBe(true);
    expect(completes('dayPeriod', 'ａ')).toBe(true);
    expect(completes('dayPeriod', 'z')).toBe(false);
    expect(completes('dayPeriod', '')).toBe(false);
    expect(completes('dayPeriod', '오', 'ko-KR')).toBe(false);
    expect(completes('dayPeriod', '오후', 'ko-KR')).toBe(true);
  });

  it('answers no for a number: a digit more may follow', () => {
    expect(completes('hour', '1')).toBe(false);
    expect(completes('minute', '30')).toBe(false);
  });
});
