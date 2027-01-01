import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { inputSizeDefaultMode, inputSizeModes } from './generated/token-modes';

/** The options of the Input. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type InputOptions = Readonly<{
  size: RootOption<typeof inputSizeModes>;
}>;

/** The options of the Input. */
export const inputOptions: InputOptions = {
  size: rootSize(
    inputSizeModes,
    inputSizeDefaultMode,
    'Height, padding and text; inside a form field it takes the size of the field.',
  ),
};
