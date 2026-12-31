import type { RootOption } from './option-types';
import { LABEL_POSITIONS, rootSize } from './option-helpers';
import { switchSizeDefaultMode, switchSizeModes } from './generated/token-modes';

/** The look of the track: a contained pill with the thumb inside, or a thin rail with the thumb on it. */
const SWITCH_VARIANTS = ['contained', 'rail'] as const;
/** The Active Color families without neutral: its checked track is the color of the unchecked track. */
const SWITCH_COLORS = ['brand', 'info', 'success', 'warning', 'danger', 'contrast'] as const;

/** The options of the Switch. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type SwitchOptions = Readonly<{
  /**
   * @cckValue contained - The thumb is inside the track.
   * @cckValue rail - The thumb sits on a thin track.
   */
  variant: RootOption<typeof SWITCH_VARIANTS>;
  size: RootOption<typeof switchSizeModes>;
  color: RootOption<typeof SWITCH_COLORS>;
  /**
   * @cckValue after - The label follows the control.
   * @cckValue before - The label comes before the control.
   */
  labelPosition: RootOption<typeof LABEL_POSITIONS>;
}>;

/** The options of the Switch. */
export const switchOptions: SwitchOptions = {
  variant: {
    attrName: 'variant',
    values: SWITCH_VARIANTS,
    default: 'contained',
    partNames: ['root'],
    description: 'Look of the track: a contained pill with the thumb inside, or a thin rail with the thumb on it.',
  },
  size: rootSize(switchSizeModes, switchSizeDefaultMode, 'Size of the track and its label text.'),
  color: {
    attrName: 'cck-color',
    values: SWITCH_COLORS,
    default: 'brand',
    partNames: ['root'],
    description: 'Color family of the checked state.',
  },
  labelPosition: {
    attrName: 'label-position',
    values: LABEL_POSITIONS,
    default: 'after',
    partNames: ['root'],
    description: 'Whether the label follows the track or precedes it, in the writing direction.',
  },
};
