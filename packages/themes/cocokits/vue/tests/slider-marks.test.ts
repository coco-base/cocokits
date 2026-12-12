// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { SliderMark as BaseMark, SliderMarks as BaseMarks } from '@cocokits/vue/slider';
import { SliderMark, SliderMarks, SliderRange, SliderRoot, SliderThumb, SliderTrack } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

describe('Slider marks of the theme', () => {
  it('re-exports SliderMarks and SliderMark of the base', () => {
    expect(SliderMarks).toBe(BaseMarks);
    expect(SliderMark).toBe(BaseMark);
  });

  it('renders a mark at every step with data-in-range under the fill', () => {
    const { container } = render(
      themed(() =>
        h(SliderRoot, { 'aria-label': 'Volume', defaultValue: 20, min: 0, max: 40, step: 10 }, () =>
          h(SliderTrack, null, () => [h(SliderRange), h(SliderMarks), h(SliderThumb)]),
        ),
      ),
    );
    const marks = [...container.querySelectorAll('.cck-slider__mark')];
    expect(marks.map((m) => m.hasAttribute('data-in-range'))).toEqual([true, true, true, false, false]);
    expect(container.querySelector('.cck-slider__marks')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders the written marks with their labels and places', () => {
    const { container } = render(
      themed(() =>
        h(SliderRoot, { 'aria-label': 'Volume', defaultValue: 25 }, () =>
          h(SliderTrack, null, () => [
            h(SliderRange),
            h(SliderMarks, null, () => [
              h(SliderMark, { value: 0 }, () => 'Low'),
              h(SliderMark, { value: 50 }, () => 'Mid'),
            ]),
            h(SliderThumb),
          ]),
        ),
      ),
    );
    const marks = [...container.querySelectorAll<HTMLElement>('.cck-slider__mark')];
    expect(marks.map((m) => m.textContent)).toEqual(['Low', 'Mid']);
    expect(marks.map((m) => m.style.getPropertyValue('--slider-mark-position'))).toEqual(['0%', '50%']);
  });
});
