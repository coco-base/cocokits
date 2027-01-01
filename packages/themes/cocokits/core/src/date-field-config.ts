import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { dateFieldSizeDefaultMode, dateFieldSizeModes } from './generated/token-modes';

/** The options of the Date field. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type DateFieldOptions = Readonly<{
  size: RootOption<typeof dateFieldSizeModes>;
}>;

/** The options of the Date field. */
export const dateFieldOptions: DateFieldOptions = {
  size: rootSize(
    dateFieldSizeModes,
    dateFieldSizeDefaultMode,
    'Height, padding and text; inside a form field it takes the size of the field.',
  ),
};
