import { BOOLEAN_VALUES, type ContentOption, type Option } from './option-types';
import { dialogContentSizeDefaultMode, dialogContentSizeModes } from './generated/token-modes';

/** Where the window sits: the middle of the viewport, or docked to one edge as a side panel. */
const DIALOG_PLACEMENTS = ['center', 'start', 'end', 'top', 'bottom'] as const;

/**
 * The sizes of the Dialog: every token mode, plus `full`, the whole viewport. No token mode can
 * hold `full`, so it takes the default mode's padding and gap.
 */
const DIALOG_SIZES: readonly [...typeof dialogContentSizeModes, 'full'] = [...dialogContentSizeModes, 'full'];

/** The options of the Dialog: each is set on the themed root and drawn on the part named by `partNames`. */
export type DialogOptions = Readonly<{
  /**
   * @cckValue full - Covers the whole screen.
   */
  size: ContentOption<typeof DIALOG_SIZES>;
  /**
   * @cckValue center - The middle of the screen.
   * @cckValue start - A panel at the start edge of the screen.
   * @cckValue end - A panel at the end edge of the screen.
   * @cckValue top - A panel at the top edge of the screen.
   * @cckValue bottom - A panel at the bottom edge of the screen.
   */
  placement: ContentOption<typeof DIALOG_PLACEMENTS>;
  headerDivider: Option<typeof BOOLEAN_VALUES, readonly ['header']>;
  footerDivider: Option<typeof BOOLEAN_VALUES, readonly ['footer']>;
}>;

/** The options of the Dialog. */
export const dialogOptions: DialogOptions = {
  size: {
    attrName: 'size',
    values: DIALOG_SIZES,
    default: dialogContentSizeDefaultMode,
    partNames: ['content'],
    description:
      'Width, padding and gap of the window; `full` covers the whole viewport. Set on the root, drawn on the content.',
  },
  placement: {
    attrName: 'placement',
    values: DIALOG_PLACEMENTS,
    default: 'center',
    partNames: ['content'],
    description:
      'Where the window sits: `center`, or docked to the `start`, `end`, `top` or `bottom` edge as a side panel. Set on the root, drawn on the content.',
  },
  headerDivider: {
    attrName: 'header-divider',
    values: BOOLEAN_VALUES,
    default: false,
    partNames: ['header'],
    description: 'A line below the header, set on the root and drawn on the header.',
  },
  footerDivider: {
    attrName: 'footer-divider',
    values: BOOLEAN_VALUES,
    default: false,
    partNames: ['footer'],
    description: 'A line above the footer, set on the root and drawn on the footer.',
  },
};
