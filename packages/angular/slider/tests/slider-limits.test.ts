import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckSliderImports } from '../index';

const slider = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('slider');

/** The `min` and `max` inputs also take the text of a number, as Signal Forms and attributes write them. */
describe('Slider limits', () => {
  it('reads a number from the text of min and max', async () => {
    await render(
      `<cck-slider aria-label="Level" min="10" max="20" [value]="15"><input cckSliderThumb /></cck-slider>`,
      {
        imports: [...CckSliderImports],
      },
    );
    expect(slider().min).toBe('10');
    expect(slider().max).toBe('20');
    expect(slider().value).toBe('15');
  });

  it('takes a bad limit for no limit', async () => {
    await render(`<cck-slider aria-label="Level" min="low" max="" [value]="15"><input cckSliderThumb /></cck-slider>`, {
      imports: [...CckSliderImports],
    });
    expect(slider().min).toBe('0');
    expect(slider().max).toBe('100');
  });
});
