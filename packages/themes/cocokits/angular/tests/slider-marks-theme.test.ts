import { Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { CckSliderImports } from '@cocokits/angular/slider';
import { describe, expect, it } from 'vitest';
import { CckSliderTheme } from '../src/index';
import { providers } from './helpers';

@Component({
  imports: [CckSliderImports, CckSliderTheme],
  template: `
    <cck-slider
      data-testid="written"
      aria-label="Temperature"
      size="lg"
      color="info"
      [value]="20"
      [min]="16"
      [max]="28"
    >
      <input cckSliderThumb />
      <cck-slider-mark [value]="16">16</cck-slider-mark>
      <cck-slider-mark [value]="24">24</cck-slider-mark>
    </cck-slider>
    <cck-slider data-testid="automatic" aria-label="Rating" [showTickMarks]="true" [min]="0" [max]="4" [step]="step">
      <input cckSliderThumb />
    </cck-slider>
  `,
})
class Host {
  readonly step = 1;
}

describe('slider theme with marks', () => {
  it('keeps the theme data-* on the root and the mark data-* of the base on each mark', async () => {
    await render(Host, { providers });
    const written = screen.getByTestId('written');
    expect(written.getAttribute('data-size')).toBe('lg');
    expect(written.getAttribute('data-cck-color')).toBe('info');
    const marks = [...written.querySelectorAll('.cck-slider__mark')];
    expect(marks.map((mark) => mark.textContent.trim())).toEqual(['16', '24']);
    expect(marks.map((mark) => mark.hasAttribute('data-in-range'))).toEqual([true, false]);
    expect(marks[0].parentElement?.getAttribute('aria-hidden')).toBe('true');
  });

  it('draws the automatic marks of showTickMarks under the theme defaults', async () => {
    await render(Host, { providers });
    const automatic = screen.getByTestId('automatic');
    expect(automatic.getAttribute('data-size')).toBe('md');
    expect(automatic.querySelectorAll('.cck-slider__mark')).toHaveLength(5);
  });
});
