import { BOOLEAN_VALUES, type RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { textareaSizeDefaultMode, textareaSizeModes } from './generated/token-modes';

/** The grip of the Textarea: `true` and `vertical` resize the height, then the width or both; `false` shows none. */
const TEXTAREA_RESIZES = [true, false, 'vertical', 'horizontal', 'both'] as const;

/** The options of the Textarea. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type TextareaOptions = Readonly<{
  size: RootOption<typeof textareaSizeModes>;
  resize: RootOption<typeof TEXTAREA_RESIZES>;
  autoResize: RootOption<typeof BOOLEAN_VALUES>;
}>;

/** The options of the Textarea. */
export const textareaOptions: TextareaOptions = {
  size: rootSize(
    textareaSizeModes,
    textareaSizeDefaultMode,
    'Padding and text; inside a FormField it takes the size of the field.',
  ),
  resize: {
    attrName: 'resize',
    values: TEXTAREA_RESIZES,
    default: true,
    partNames: ['root'],
    description:
      'Which way the grip resizes the box: vertical (true), horizontal or both. False shows no grip. It has no effect with autoResize.',
  },
  autoResize: {
    attrName: 'auto-resize',
    values: BOOLEAN_VALUES,
    default: false,
    partNames: ['root'],
    description: 'Grows with its content between the min and max rows.',
  },
};
