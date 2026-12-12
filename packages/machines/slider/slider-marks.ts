import { dataAttr } from '@cocokits/utils';
import type { SliderIssue, SliderMarkProps, SliderScale } from './slider.types';

/** More automatic marks than this give one development warning; they are still rendered. */
const MANY_MARKS = 100;

/**
 * A value as a percent of the scale, as the thumbs and the marks write it.
 *
 * @param value - The value.
 * @param min - The lowest value of the scale.
 * @param max - The highest value of the scale.
 * @returns The percent, as CSS text with at most four decimals.
 */
export const sliderPercent = (value: number, min: number, max: number): string =>
  `${String(Number((((value - min) / (max - min)) * 100).toFixed(4)))}%`;

/**
 * The values of the automatic marks: one at every grid point, `min`, `min + step`, up to the last grid point at
 * or below `max`, rounded as the value is.
 *
 * @param scale - The scale from `resolveSliderScale`.
 * @returns The grid points, lowest first.
 */
export function getSliderMarkValues(scale: SliderScale): readonly number[] {
  const count = Math.round((scale.last - scale.min) / scale.step);
  return Array.from({ length: count + 1 }, (_, n) =>
    Number((scale.min + n * scale.step).toFixed(Math.min(scale.decimals, 100))),
  );
}

/**
 * The warnings of the marks: a written mark outside the scale or not a finite number, and many automatic marks.
 *
 * @param scale - The scale.
 * @param written - The values of the written marks; leave it out for the automatic marks.
 * @returns The warnings; empty when the marks are fine.
 */
export function getSliderMarkIssues(scale: SliderScale, written?: readonly number[]): readonly SliderIssue[] {
  if (written === undefined) {
    const count = Math.round((scale.last - scale.min) / scale.step) + 1;
    return count <= MANY_MARKS
      ? []
      : [
          {
            level: 'warning',
            message: `CocoKits: the Slider draws ${String(count)} automatic marks. Use a larger \`step\` or write the marks you need as mark parts.`,
          },
        ];
  }
  return written
    .filter((value) => !isInScale(value, scale))
    .map((value) => ({
      level: 'warning',
      message: `CocoKits: the Slider mark ${String(value)} is outside the scale ${String(scale.min)} to ${String(scale.max)}, or not a finite number; it is hidden.`,
    }));
}

const isInScale = (value: number, scale: SliderScale): boolean =>
  Number.isFinite(value) && value >= scale.min && value <= scale.max;

/**
 * The props of one mark: its place, and whether it lies in the filled range.
 *
 * @param value - The value of the mark.
 * @param scale - The scale.
 * @param values - The shown numbers: one thumb fills from `min`, two fill between them.
 * @param facts - The orientation and disabled facts the parts share.
 * @returns The mark props.
 */
export function getSliderMarkProps(
  value: number,
  scale: SliderScale,
  values: readonly number[],
  facts: Pick<SliderMarkProps, 'class' | 'data-orientation' | 'data-disabled'>,
): SliderMarkProps {
  const inScale = isInScale(value, scale);
  const [first = scale.min, second] = values;
  const [from, to] = second === undefined ? [scale.min, first] : [first, second];
  return {
    ...facts,
    'data-in-range': dataAttr(inScale && value >= from && value <= to),
    hidden: inScale ? undefined : true,
    style: { '--slider-mark-position': inScale ? sliderPercent(value, scale.min, scale.max) : '0%' },
  };
}
