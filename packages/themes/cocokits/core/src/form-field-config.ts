import type { OptionalOption, Option } from './option-types';
import { formFieldSizeDefaultMode, formFieldSizeModes, formFieldWidthModes } from './generated/token-modes';

/** The options of the Form Field. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type FormFieldOptions = Readonly<{
  size: Option<typeof formFieldSizeModes, readonly ['root', 'inputWrapper']>;
  width: OptionalOption<typeof formFieldWidthModes>;
}>;

/** The options of the Form Field. */
export const formFieldOptions: FormFieldOptions = {
  size: {
    attrName: 'size',
    values: formFieldSizeModes,
    default: formFieldSizeDefaultMode,
    partNames: ['root', 'inputWrapper'],
    description: 'Height, padding and text of the input box.',
  },
  width: {
    attrName: 'width',
    values: formFieldWidthModes,
    default: null,
    partNames: ['root'],
    description: 'Width of the field. Without it the field keeps the width its layout gives it.',
  },
};
