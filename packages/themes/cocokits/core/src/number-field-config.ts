import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { numberFieldSizeDefaultMode, numberFieldSizeModes } from './generated/token-modes';

/** No token collection holds the layouts, so they are written by hand. */
const NUMBER_FIELD_STEPPER_LAYOUTS = ['split', 'stacked'] as const;

/** The options of the Number field. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type NumberFieldOptions = Readonly<{
  size: RootOption<typeof numberFieldSizeModes>;
  /**
   * @cckValue split - One button on each side of the input.
   * @cckValue stacked - Both buttons at the end of the input, one above the other.
   */
  stepperLayout: RootOption<typeof NUMBER_FIELD_STEPPER_LAYOUTS>;
}>;

/** The options of the Number field. */
export const numberFieldOptions: NumberFieldOptions = {
  size: rootSize(
    numberFieldSizeModes,
    numberFieldSizeDefaultMode,
    'Height, padding and size of the stepper icons; inside a form field it takes the size of the field.',
  ),
  stepperLayout: {
    attrName: 'stepper-layout',
    values: NUMBER_FIELD_STEPPER_LAYOUTS,
    default: 'split',
    partNames: ['root'],
    description:
      'Where the steppers sit: split around the input in DOM order, or stacked, Increment over Decrement, at the end of the field.',
  },
};
