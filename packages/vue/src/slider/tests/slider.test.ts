import { describe, expect, it } from 'vitest';
import * as entry from '../index';

describe('@cocokits/vue/slider', () => {
  it('exports the five parts and the config provider', () => {
    expect(Object.keys(entry).sort()).toEqual([
      'SliderRange',
      'SliderRoot',
      'SliderThumb',
      'SliderTrack',
      'SliderValue',
      'provideSliderConfig',
    ]);
  });
});
