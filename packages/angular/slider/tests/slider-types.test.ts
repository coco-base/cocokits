import type { InputSignal, OutputEmitterRef } from '@angular/core';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type { CckSlider, SliderChangeDetails, SliderChangeReason, SliderOrientation, SliderValue } from '../index';

describe('Slider types', () => {
  it('names what the change output sends, with the value', () => {
    expectTypeOf<CckSlider['valueChangeDetails']>().toEqualTypeOf<OutputEmitterRef<SliderChangeDetails>>();
    expectTypeOf<SliderChangeDetails['value']>().toEqualTypeOf<SliderValue>();
    expectTypeOf<SliderChangeDetails['reason']>().toEqualTypeOf<SliderChangeReason>();
    expect(true).toBe(true);
  });

  it('names the values of the orientation input', () => {
    expectTypeOf<CckSlider['orientation']>().toEqualTypeOf<InputSignal<SliderOrientation>>();
    expect(true).toBe(true);
  });
});
