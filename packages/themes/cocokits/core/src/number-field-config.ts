import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { numberFieldSizeDefaultMode, numberFieldSizeModes } from './generated/token-modes';

/** The options of the Number field. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type NumberFieldOptions = Readonly<{
  size: RootOption<typeof numberFieldSizeModes>;
}>;

/** The options of the Number field. */
export const numberFieldOptions: NumberFieldOptions = {
  size: rootSize(
    numberFieldSizeModes,
    numberFieldSizeDefaultMode,
    'Height, padding, text and stepper icons; inside a FormField it takes the size of the field.',
  ),
};
