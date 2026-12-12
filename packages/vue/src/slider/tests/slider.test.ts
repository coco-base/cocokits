import { describe, expect, it } from 'vitest';
import * as entry from '../index';

describe('@cocokits/vue/slider', () => {
  it('exports the seven parts and the config provider', () => {
    expect(Object.keys(entry).sort()).toEqual([
      'SliderMark',
      'SliderMarks',
      'SliderRange',
      'SliderRoot',
      'SliderThumb',
      'SliderTrack',
      'SliderValue',
      'provideSliderConfig',
    ]);
  });
});
