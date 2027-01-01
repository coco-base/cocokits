import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { timeFieldSizeDefaultMode, timeFieldSizeModes } from './generated/token-modes';

/** The options of the Time field. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type TimeFieldOptions = Readonly<{
  size: RootOption<typeof timeFieldSizeModes>;
}>;

/** The options of the Time field. */
export const timeFieldOptions: TimeFieldOptions = {
  size: rootSize(
    timeFieldSizeModes,
    timeFieldSizeDefaultMode,
    'Height, padding and text; inside a form field it takes the size of the field.',
  ),
};
