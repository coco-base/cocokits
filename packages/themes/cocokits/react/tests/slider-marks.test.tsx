// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Slider as BaseSlider } from '@cocokits/react/slider';
import { Slider } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

describe('Slider marks of the theme', () => {
  it('shares Marks and Mark with the base', () => {
    expect(Slider.Marks).toBe(BaseSlider.Marks);
    expect(Slider.Mark).toBe(BaseSlider.Mark);
  });

  it('renders a mark at every step with data-in-range under the fill', () => {
    const { container } = render(
      themed(
        <Slider.Root aria-label="Volume" defaultValue={20} min={0} max={40} step={10}>
          <Slider.Track>
            <Slider.Range />
            <Slider.Marks />
            <Slider.Thumb />
          </Slider.Track>
        </Slider.Root>,
      ),
    );
    const marks = container.querySelectorAll('.cck-slider__mark');
    expect(marks).toHaveLength(5);
    expect([...marks].map((m) => m.hasAttribute('data-in-range'))).toEqual([true, true, true, false, false]);
    expect(container.querySelector('.cck-slider__marks')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('slider')).toBeTruthy();
  });

  it('renders the written marks with their labels and places', () => {
    const { container } = render(
      themed(
        <Slider.Root aria-label="Volume" defaultValue={25}>
          <Slider.Track>
            <Slider.Range />
            <Slider.Marks>
              <Slider.Mark value={0}>Low</Slider.Mark>
              <Slider.Mark value={50}>Mid</Slider.Mark>
            </Slider.Marks>
            <Slider.Thumb />
          </Slider.Track>
        </Slider.Root>,
      ),
    );
    const marks = [...container.querySelectorAll<HTMLElement>('.cck-slider__mark')];
    expect(marks.map((m) => m.textContent)).toEqual(['Low', 'Mid']);
    expect(marks.map((m) => m.style.getPropertyValue('--slider-mark-position'))).toEqual(['0%', '50%']);
  });
});
