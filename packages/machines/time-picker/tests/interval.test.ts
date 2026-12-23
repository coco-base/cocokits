import { describe, expect, it } from 'vitest';
import { parseTimeInterval } from '../index';

describe('parseTimeInterval', () => {
  it.each<{ input: unknown; seconds: number | null }>([
    { input: 45, seconds: 2700 },
    { input: '45', seconds: 2700 },
    { input: '15m', seconds: 900 },
    { input: '15 MIN', seconds: 900 },
    { input: '1.5 hours', seconds: 5400 },
    { input: '90 min', seconds: 5400 },
    { input: '30s', seconds: 30 },
    { input: '2h', seconds: 7200 },
    { input: '1 Hour', seconds: 3600 },
    { input: '10 minutes', seconds: 600 },
    { input: '20 Seconds', seconds: 20 },
    { input: ' 5 m ', seconds: 300 },
    { input: '.5h', seconds: 1800 },
    { input: 0.5, seconds: 30 },
    { input: '0.5s', seconds: 1 },
    { input: '0.2 s', seconds: 1 },
    { input: '', seconds: null },
    { input: 'abc', seconds: null },
    { input: '5 days', seconds: null },
    { input: 'm', seconds: null },
    { input: '-5', seconds: null },
    { input: '1e3', seconds: null },
    { input: 'Infinity', seconds: null },
    { input: null, seconds: null },
    { input: undefined, seconds: null },
    { input: {}, seconds: null },
    { input: 0, seconds: null },
    { input: -5, seconds: null },
    { input: '0s', seconds: null },
    { input: '0', seconds: null },
    { input: Number.NaN, seconds: null },
    { input: Number.POSITIVE_INFINITY, seconds: null },
    { input: Number.NEGATIVE_INFINITY, seconds: null },
  ])('reads $input as $seconds seconds', ({ input, seconds }) => {
    expect(parseTimeInterval(input)).toBe(seconds);
  });
});
