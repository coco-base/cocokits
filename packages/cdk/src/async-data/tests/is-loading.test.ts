import { describe, expect, it } from 'vitest';
import { isLoading } from '../index';

describe('isLoading', () => {
  it.each([
    { loading: false, autoLoading: false, waiting: false, expected: false },
    { loading: false, autoLoading: false, waiting: true, expected: false },
    { loading: false, autoLoading: true, waiting: false, expected: false },
    { loading: false, autoLoading: true, waiting: true, expected: true },
    { loading: true, autoLoading: false, waiting: false, expected: true },
    { loading: true, autoLoading: false, waiting: true, expected: true },
    { loading: true, autoLoading: true, waiting: false, expected: true },
    { loading: true, autoLoading: true, waiting: true, expected: true },
  ])('is $expected for loading $loading, autoLoading $autoLoading, waiting $waiting', ({ expected, ...facts }) => {
    expect(isLoading(facts)).toBe(expected);
  });
});
