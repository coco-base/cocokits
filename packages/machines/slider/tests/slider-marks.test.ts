import { describe, expect, it, vi } from 'vitest';
import {
  getSliderMarkIssues,
  getSliderMarkValues,
  getSliderProps,
  resolveSliderScale,
  sliderMeta,
  type SliderProps,
} from '../index';

const parts = (over: Partial<SliderProps> = {}) => getSliderProps({ baseId: 's1', ...over }, vi.fn());

describe('the marks part', () => {
  it('has its class, the facts and aria-hidden, and no role', () => {
    const { marks } = parts({ orientation: 'vertical', disabled: true });
    expect(marks).toMatchObject({
      class: 'cck-slider__marks',
      'data-orientation': 'vertical',
      'data-disabled': '',
      'aria-hidden': 'true',
    });
    expect(marks).not.toHaveProperty('role');
    expect(sliderMeta.roles.marks).toBeNull();
    expect(sliderMeta.roles.mark).toBeNull();
  });
});

describe('getSliderMarkValues', () => {
  it('lists every grid point up to the last one at or below max', () => {
    expect(getSliderMarkValues(resolveSliderScale({ min: 0, max: 10, step: 5 }))).toEqual([0, 5, 10]);
    expect(getSliderMarkValues(resolveSliderScale({ min: 0, max: 9, step: 4 }))).toEqual([0, 4, 8]);
  });

  it('rounds as the value is', () => {
    expect(getSliderMarkValues(resolveSliderScale({ min: 0, max: 0.3, step: 0.1 }))).toEqual([0, 0.1, 0.2, 0.3]);
  });
});

describe('one mark', () => {
  it('writes its place in percent', () => {
    const p = parts({ min: 10, max: 30, value: 10 });
    expect(p.mark(20).style['--slider-mark-position']).toBe('50%');
    expect(p.mark(20).class).toBe('cck-slider__mark');
    expect(p.mark(20)['data-orientation']).toBe('horizontal');
  });

  it('is in range from min to the thumb with one thumb', () => {
    const p = parts({ value: 50 });
    expect(p.mark(0)['data-in-range']).toBe('');
    expect(p.mark(50)['data-in-range']).toBe('');
    expect(p.mark(51)['data-in-range']).toBeUndefined();
  });

  it('is in range between the thumbs of a range', () => {
    const p = parts({ value: [20, 60] });
    expect(p.mark(10)['data-in-range']).toBeUndefined();
    expect(p.mark(20)['data-in-range']).toBe('');
    expect(p.mark(60)['data-in-range']).toBe('');
    expect(p.mark(70)['data-in-range']).toBeUndefined();
  });

  it('follows the value', () => {
    expect(parts({ value: 10 }).mark(30)['data-in-range']).toBeUndefined();
    expect(parts({ value: 40 }).mark(30)['data-in-range']).toBe('');
  });

  it('need not be on the grid', () => {
    expect(parts({ step: 10, value: 0 }).mark(25).style['--slider-mark-position']).toBe('25%');
  });

  it.each([-1, 101, Number.NaN, Number.POSITIVE_INFINITY])('hides the value %s outside the scale', (value) => {
    const mark = parts({ value: 100 }).mark(value);
    expect(mark.hidden).toBe(true);
    expect(mark['data-in-range']).toBeUndefined();
  });

  it('is shown at the ends of the scale', () => {
    expect(parts().mark(0).hidden).toBeUndefined();
    expect(parts().mark(100).hidden).toBeUndefined();
  });

  it('shows the disabled fact', () => {
    expect(parts({ disabled: true }).mark(5)['data-disabled']).toBe('');
  });
});

describe('getSliderMarkIssues', () => {
  const scale = resolveSliderScale({ min: 0, max: 100 });

  it('warns for a written mark outside the scale, naming the value and the scale', () => {
    const issues = getSliderMarkIssues(scale, [10, 150]);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.level).toBe('warning');
    expect(issues[0]?.message).toContain('150');
    expect(issues[0]?.message).toContain('0 to 100');
    expect(getSliderMarkIssues(scale, [Number.NaN])).toHaveLength(1);
    expect(getSliderMarkIssues(scale, [0, 100])).toEqual([]);
  });

  it('warns once above 100 automatic marks and names the fix', () => {
    expect(getSliderMarkIssues(resolveSliderScale({ min: 0, max: 99 }))).toEqual([]);
    expect(getSliderMarkIssues(scale)).toHaveLength(1);
    const issues = getSliderMarkIssues(resolveSliderScale({ min: 0, max: 1000 }));
    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toMatch(/larger `step`/);
  });
});
