import { describe, expect, it } from 'vitest';
import { parseTimeInterval } from '../index';

describe('parseTimeInterval', () => {
  it.each<[unknown, number | null]>([
    [45, 2700],
    ['45', 2700],
    ['15m', 900],
    ['15 MIN', 900],
    ['1.5 hours', 5400],
    ['90 min', 5400],
    ['30s', 30],
    ['2h', 7200],
    ['1 Hour', 3600],
    ['10 minutes', 600],
    ['20 Seconds', 20],
    [' 5 m ', 300],
    ['.5h', 1800],
    [0.5, 30],
    ['0.5s', 1],
    ['0.2 s', 1],
    ['', null],
    ['abc', null],
    ['5 days', null],
    ['m', null],
    ['-5', null],
    ['1e3', null],
    ['Infinity', null],
    [null, null],
    [undefined, null],
    [{}, null],
    [0, null],
    [-5, null],
    ['0s', null],
    ['0', null],
    [Number.NaN, null],
    [Number.POSITIVE_INFINITY, null],
    [Number.NEGATIVE_INFINITY, null],
  ])('reads %j as %j seconds', (input, seconds) => {
    expect(parseTimeInterval(input)).toBe(seconds);
  });
});
