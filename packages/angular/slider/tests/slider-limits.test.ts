import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckSliderImports } from '../index';

const slider = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('slider');

/** The number inputs also take the text of a number, as attributes and Signal Forms write them. */
describe('Slider limits', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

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

  it('reads step, largeStep and minStepsBetweenThumbs from text', async () => {
    await render(
      `<cck-slider aria-label="Level" step="10" largeStep="30" minStepsBetweenThumbs="2" [value]="[33, 34]"><input
         cckSliderStartThumb /><input cckSliderEndThumb /></cck-slider>`,
      { imports: [...CckSliderImports] },
    );
    const [start, end] = screen.getAllByRole<HTMLInputElement>('slider');
    expect([start.value, end.value]).toEqual(['30', '50']);
    start.focus();
    await userEvent.setup().keyboard('{PageDown}');
    expect(start.value).toBe('0');
  });

  it.each(['min', 'max', 'step', 'largeStep', 'minStepsBetweenThumbs'])(
    'warns about a %s that is not a number',
    async (name) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      await render(`<cck-slider aria-label="Level" ${name}="low"><input cckSliderThumb /></cck-slider>`, {
        imports: [...CckSliderImports],
      });
      expect(warn.mock.calls.filter(([message]) => String(message).includes(name))).toHaveLength(1);
    },
  );

  it('takes a bad limit for no limit', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-slider aria-label="Level" min="low" max="" [value]="15"><input cckSliderThumb /></cck-slider>`, {
      imports: [...CckSliderImports],
    });
    expect(slider().min).toBe('0');
    expect(slider().max).toBe('100');
  });
});
