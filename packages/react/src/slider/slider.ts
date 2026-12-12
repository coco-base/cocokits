import { SliderMark } from './slider-mark';
import { SliderMarks } from './slider-marks';
import type { SliderMarkProps, SliderMarksProps } from './slider-marks.types';
import { SliderRange } from './slider-range';
import { SliderRoot } from './slider-root';
import { SliderThumb } from './slider-thumb';
import { SliderTrack } from './slider-track';
import { SliderValue } from './slider-value';
import type {
  SliderPart,
  SliderRangeProps,
  SliderRootProps,
  SliderThumbProps,
  SliderTrackProps,
  SliderValueProps,
} from './slider.types';

/** The shape of the {@link Slider} namespace. */
interface SliderNamespace {
  readonly Root: SliderPart<SliderRootProps>;
  readonly Track: SliderPart<SliderTrackProps>;
  readonly Range: SliderPart<SliderRangeProps>;
  readonly Thumb: SliderPart<SliderThumbProps>;
  readonly Value: SliderPart<SliderValueProps>;
  readonly Marks: SliderPart<SliderMarksProps>;
  readonly Mark: SliderPart<SliderMarkProps>;
}

/**
 * The Slider parts as a namespace: `Slider.Root`, `Slider.Track`, `Slider.Range`, `Slider.Thumb`,
 * `Slider.Value`, `Slider.Marks` and `Slider.Mark`. A control that picks a number, or a range of two numbers, on a track.
 */
export const Slider: SliderNamespace = {
  Root: SliderRoot,
  Track: SliderTrack,
  Range: SliderRange,
  Thumb: SliderThumb,
  Value: SliderValue,
  Marks: SliderMarks,
  Mark: SliderMark,
};
