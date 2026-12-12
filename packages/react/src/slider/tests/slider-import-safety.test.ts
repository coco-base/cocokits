// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/slider import safety', () => {
  it('imports in plain Node, without window or document, and exports the namespace and the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'Slider',
      'SliderConfigProvider',
      'SliderMark',
      'SliderMarks',
      'SliderRange',
      'SliderRoot',
      'SliderThumb',
      'SliderTrack',
      'SliderValue',
    ]);
    expect(entry.Slider.Root).toBe(entry.SliderRoot);
    expect(entry.Slider.Track).toBe(entry.SliderTrack);
    expect(entry.Slider.Range).toBe(entry.SliderRange);
    expect(entry.Slider.Thumb).toBe(entry.SliderThumb);
    expect(entry.Slider.Value).toBe(entry.SliderValue);
    expect(entry.Slider.Marks).toBe(entry.SliderMarks);
    expect(entry.Slider.Mark).toBe(entry.SliderMark);
    expect([entry.SliderMarks.displayName, entry.SliderMark.displayName]).toEqual(['Slider.Marks', 'Slider.Mark']);
    expect(
      [entry.SliderRoot, entry.SliderTrack, entry.SliderRange, entry.SliderThumb, entry.SliderValue].map(
        (part) => part.displayName,
      ),
    ).toEqual(['Slider.Root', 'Slider.Track', 'Slider.Range', 'Slider.Thumb', 'Slider.Value']);
  });
});
