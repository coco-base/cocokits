import type { Option, RootOption } from './option-types';
import { rootSize } from './option-helpers';
import {
  progressSizeDefaultMode,
  progressSizeModes,
  progressSpeedDefaultMode,
  progressSpeedModes,
} from './generated/token-modes';

/** The drawing of the progress: a bar, or a ring (a ring without a value is a spinner). */
const PROGRESS_SHAPES = ['bar', 'circle'] as const;
/** The movement of a progress without a value; no token collection holds it. */
const PROGRESS_ANIMATIONS = ['loop', 'elastic', 'pulse'] as const;
/** The Active Color families without neutral: its `color` is the track color, so the done part would not show. */
const PROGRESS_COLORS = ['brand', 'info', 'success', 'warning', 'danger', 'contrast'] as const;
/** The parts the shape changes: all of them, as the ring lays out the label and the value differently. */
const SHAPE_PARTS = ['root', 'track', 'indicator', 'label', 'value'] as const;

/** The options of the Progress. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type ProgressOptions = Readonly<{
  /**
   * @cckValue bar - A bar.
   * @cckValue circle - A ring; without a value it is a spinner.
   */
  shape: Option<typeof PROGRESS_SHAPES, typeof SHAPE_PARTS>;
  size: RootOption<typeof progressSizeModes>;
  color: RootOption<typeof PROGRESS_COLORS>;
  /**
   * @cckValue loop - Moves at one speed.
   * @cckValue elastic - Grows and shrinks while it moves.
   * @cckValue pulse - Fades in place.
   */
  animation: Option<typeof PROGRESS_ANIMATIONS, readonly ['indicator']>;
  /**
   * @cckValue normal - The usual speed of the movement.
   * @cckValue slow - Slower than normal.
   * @cckValue fast - Faster than normal.
   */
  speed: RootOption<typeof progressSpeedModes>;
}>;

/** The options of the Progress. */
export const progressOptions: ProgressOptions = {
  shape: {
    attrName: 'shape',
    values: PROGRESS_SHAPES,
    default: 'bar',
    partNames: SHAPE_PARTS,
    description: 'Draws the progress as a bar or as a ring; a ring without a value is a spinner.',
  },
  size: rootSize(
    progressSizeModes,
    progressSizeDefaultMode,
    'Thickness of the bar, or diameter and thickness of the ring.',
  ),
  color: {
    attrName: 'cck-color',
    values: PROGRESS_COLORS,
    default: 'brand',
    partNames: ['root'],
    description: 'Color family of the done part.',
  },
  animation: {
    attrName: 'animation',
    values: PROGRESS_ANIMATIONS,
    default: 'loop',
    partNames: ['indicator'],
    description: 'How a progress without a value moves: at one pace, stretching while it moves, or fading in place.',
  },
  speed: {
    attrName: 'speed',
    values: progressSpeedModes,
    default: progressSpeedDefaultMode,
    partNames: ['root'],
    description: 'Pace of the movement of a progress without a value.',
  },
};
