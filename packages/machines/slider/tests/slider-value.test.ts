import { describe, expect, it } from 'vitest';
import {
  getSliderLimits,
  isSameSliderValue,
  normalizeSliderValue,
  resolveSliderScale,
  setSliderThumb,
  snapSliderValue,
  type SliderValue,
} from '../index';

const scale = (input: Parameters<typeof resolveSliderScale>[0] = {}) => resolveSliderScale(input);

describe('resolveSliderScale', () => {
  it.each([
    { input: {}, expected: { min: 0, max: 100, step: 1, largeStep: 10, gap: 0, last: 100 } },
    { input: { min: 0, max: 10, step: 3 }, expected: { min: 0, max: 10, step: 3, largeStep: 30, gap: 0, last: 9 } },
    {
      input: { min: 0, max: 1, step: 0.1, minStepsBetweenThumbs: 2 },
      expected: { min: 0, max: 1, step: 0.1, largeStep: 1, gap: 0.2, last: 1 },
    },
    { input: { min: 5, max: 6, step: 0.25, largeStep: 0.5 }, expected: { largeStep: 0.5, last: 6 } },
  ])('resolves $input', ({ input, expected }) => {
    expect(scale(input)).toMatchObject(expected);
    expect(scale(input).issues).toEqual([]);
  });

  it.each([
    { name: 'max equal to min', input: { min: 5, max: 5 }, expected: { min: 5, max: 6, step: 1 } },
    { name: 'max below min', input: { min: 5, max: 1 }, expected: { min: 5, max: 6, step: 1 } },
    { name: 'a zero step', input: { step: 0 }, expected: { max: 100, step: 1 } },
    { name: 'a negative step', input: { step: -2 }, expected: { max: 100, step: 1 } },
    { name: 'NaN limits', input: { min: Number.NaN, max: Number.NaN }, expected: { min: 0, max: 100 } },
    { name: 'an infinite step', input: { step: Infinity }, expected: { step: 1 } },
    { name: 'a bad largeStep', input: { step: 2, largeStep: 0 }, expected: { largeStep: 20 } },
    { name: 'a bad gap', input: { minStepsBetweenThumbs: -3 }, expected: { gap: 0 } },
  ])('repairs $name with a warning', ({ input, expected }) => {
    const result = scale(input);
    expect(result).toMatchObject(expected);
    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.issues.every((issue) => issue.level === 'warning')).toBe(true);
  });

  it('takes the decimals from the step and the minimum', () => {
    expect(scale({ step: 0.1 }).decimals).toBe(1);
    expect(scale({ min: 0.005, step: 1 }).decimals).toBe(3);
    expect(scale({ step: 1e-7 }).decimals).toBe(7);
    expect(scale({ step: 5 }).decimals).toBe(0);
  });
});

describe('snapSliderValue', () => {
  it.each([
    { input: { min: 0, max: 100 }, value: 33.4, expected: 33 },
    { input: { min: 0, max: 100 }, value: 33.6, expected: 34 },
    { input: { min: 0, max: 10, step: 3 }, value: 10, expected: 9 },
    { input: { min: 0, max: 10, step: 3 }, value: 100, expected: 9 },
    { input: { min: 0, max: 10, step: 3 }, value: 7.4, expected: 6 },
    { input: { min: 0, max: 10, step: 3 }, value: 7.6, expected: 9 },
    { input: { min: 0, max: 1, step: 0.1 }, value: 0.30000000000000004, expected: 0.3 },
    { input: { min: 0, max: 1, step: 0.1 }, value: 0.3, expected: 0.3 },
    { input: { min: 0, max: 1, step: 0.1 }, value: 0.2 + 0.1, expected: 0.3 },
    { input: { min: 0, max: 1, step: 0.1 }, value: 0.95, expected: 1 },
    { input: { min: 0, max: 0.3, step: 0.1 }, value: 5, expected: 0.3 },
    { input: { min: -50, max: 50, step: 10 }, value: -1000, expected: -50 },
    { input: { min: 3, max: 20, step: 5 }, value: 14, expected: 13 },
  ])('snaps $value on $input to $expected', ({ input, value, expected }) => {
    expect(snapSliderValue(value, scale(input))).toBe(expected);
  });
});

describe('getSliderLimits and setSliderThumb', () => {
  const s = scale({ min: 0, max: 100, minStepsBetweenThumbs: 2 });

  it('limits the thumbs by their neighbour and the gap', () => {
    expect(getSliderLimits([20, 80], 0, s)).toEqual({ min: 0, max: 78 });
    expect(getSliderLimits([20, 80], 1, s)).toEqual({ min: 22, max: 100 });
    expect(getSliderLimits([50], 0, s)).toEqual({ min: 0, max: 100 });
  });

  it('keeps the thumbs from crossing', () => {
    expect(setSliderThumb([20, 80], 0, 95, s)).toEqual([78, 80]);
    expect(setSliderThumb([20, 80], 1, 5, s)).toEqual([20, 22]);
    expect(setSliderThumb([20, 80], 1, 200, s)).toEqual([20, 100]);
    expect(setSliderThumb([50], 0, 200, s)).toEqual([100]);
  });

  it('lets thumbs meet with a gap of 0', () => {
    expect(setSliderThumb([20, 80], 0, 90, scale())).toEqual([80, 80]);
  });
});

describe('normalizeSliderValue (the "Values from outside" table)', () => {
  const s = scale({ min: 0, max: 100 });
  const gap = scale({ min: 0, max: 100, minStepsBetweenThumbs: 10 });
  const coarse = scale({ min: 0, max: 10, step: 3 });

  it.each([
    { name: 'a number', scale: s, value: 40, expected: 40, issues: 0 },
    { name: 'no value', scale: s, value: undefined, expected: 0, issues: 0 },
    { name: 'null', scale: s, value: null, expected: 0, issues: 0 },
    { name: 'a number off the grid', scale: coarse, value: 7, expected: 6, issues: 0 },
    { name: 'a number above max', scale: coarse, value: 99, expected: 9, issues: 0 },
    { name: 'a number below min', scale: s, value: -5, expected: 0, issues: 0 },
    { name: 'NaN', scale: s, value: Number.NaN, expected: 0, issues: 1 },
    { name: 'Infinity', scale: s, value: Infinity, expected: 0, issues: 1 },
    { name: 'a string', scale: s, value: '40', expected: 0, issues: 1 },
    { name: 'a pair', scale: s, value: [20, 80], expected: [20, 80], issues: 0 },
    { name: 'a reversed pair', scale: s, value: [80, 20], expected: [20, 80], issues: 0 },
    { name: 'a pair off the grid', scale: coarse, value: [4, 8], expected: [3, 9], issues: 0 },
    { name: 'a pair closer than the gap', scale: gap, value: [50, 52], expected: [50, 60], issues: 0 },
    { name: 'a pair closer than the gap at the top', scale: gap, value: [95, 99], expected: [90, 100], issues: 0 },
    { name: 'a pair of equal values with no gap', scale: s, value: [30, 30], expected: [30, 30], issues: 0 },
    { name: 'a pair of NaN and Infinity', scale: s, value: [Number.NaN, Infinity], expected: [0, 100], issues: 1 },
    { name: 'a pair with one NaN', scale: s, value: [Number.NaN, 60], expected: [0, 60], issues: 1 },
    { name: 'a pair with a string', scale: s, value: [10, '60'], expected: [10, 100], issues: 1 },
    { name: 'a pair of three', scale: s, value: [1, 2, 3], expected: 0, issues: 1 },
    { name: 'an empty array', scale: s, value: [], expected: 0, issues: 1 },
    { name: 'a pair of one', scale: s, value: [5], expected: 0, issues: 1 },
  ])('shows $name as $expected', ({ scale: sc, value, expected, issues }) => {
    const result = normalizeSliderValue(value, sc);
    expect(result.value).toEqual(expected);
    expect(result.issues).toHaveLength(issues);
  });

  it('names the fix in an array of the wrong length, as an error', () => {
    const [issue] = normalizeSliderValue([1, 2, 3], s).issues;
    expect(issue?.level).toBe('error');
    expect(issue?.message).toMatch(/pair/);
  });

  it('warns for a number that is not finite', () => {
    expect(normalizeSliderValue(Number.NaN, s).issues[0]?.level).toBe('warning');
  });

  it('gives a pair even when the gap is wider than the scale', () => {
    const wide = scale({ min: 0, max: 10, minStepsBetweenThumbs: 20 });
    expect(normalizeSliderValue([3, 4], wide).value).toEqual([0, 10]);
  });
});

describe('isSameSliderValue', () => {
  it.each([
    { a: 3, b: 3, expected: true },
    { a: 3, b: 4, expected: false },
    { a: [1, 2], b: [1, 2], expected: true },
    { a: [1, 2], b: [1, 3], expected: false },
    { a: 1, b: [1, 1], expected: false },
  ] satisfies { a: SliderValue; b: SliderValue; expected: boolean }[])('$a and $b: $expected', ({ a, b, expected }) => {
    expect(isSameSliderValue(a, b)).toBe(expected);
  });
});
