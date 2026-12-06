import type { ContentOption } from './option-types';
import { dialogContentSizeDefaultMode, dialogContentSizeModes } from './generated/token-modes';

/** The options of the Dialog: the size is set on the themed root and drawn on the content. */
export type DialogOptions = Readonly<{
  size: ContentOption<typeof dialogContentSizeModes>;
}>;

/** The options of the Dialog. */
export const dialogOptions: DialogOptions = {
  size: {
    attrName: 'size',
    values: dialogContentSizeModes,
    default: dialogContentSizeDefaultMode,
    partNames: ['content'],
    description: 'Width, padding and gap of the window, set on the root and drawn on the content.',
  },
};
