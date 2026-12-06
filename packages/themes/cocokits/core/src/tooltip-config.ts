import type { ContentOption } from './option-types';
import { tooltipContentSizeDefaultMode, tooltipContentSizeModes } from './generated/token-modes';

/** The options of the Tooltip: the size is set on the themed root and drawn on the content. */
export type TooltipOptions = Readonly<{
  size: ContentOption<typeof tooltipContentSizeModes>;
}>;

/** The options of the Tooltip. */
export const tooltipOptions: TooltipOptions = {
  size: {
    attrName: 'size',
    values: tooltipContentSizeModes,
    default: tooltipContentSizeDefaultMode,
    partNames: ['content'],
    description: 'Padding, width and text of the bubble, set on the root and drawn on the content.',
  },
};
