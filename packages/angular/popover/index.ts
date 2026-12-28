import { CckPopoverAnchor } from './popover-anchor';
import { CckPopoverArrow } from './popover-arrow';
import { CckPopoverClose } from './popover-close';
import { CckPopoverContent } from './popover-content';
import { CckPopoverDescription } from './popover-description';
import { CckPopoverTitle } from './popover-title';
import { CckPopoverTrigger } from './popover-trigger';

export { CckPopover } from './popover';
export type { PopoverChangeDetails, PopoverOpenChangeReason } from './popover';
export { CckPopoverAnchor } from './popover-anchor';
export { CckPopoverArrow } from './popover-arrow';
export { CckPopoverClose } from './popover-close';
export { CckPopoverContent } from './popover-content';
export { CckPopoverDescription } from './popover-description';
export { CCK_POPOVER_CONFIG, injectPopoverConfig, provideCckPopoverConfig } from './popover-config';
export type { CckPopoverConfig } from './popover-config';
export { CckPopoverTitle } from './popover-title';
export { CckPopoverTrigger } from './popover-trigger';

/**
 * Everything you need to write a Popover in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckPopoverImports]
 */
export const CckPopoverImports = [
  CckPopoverTrigger,
  CckPopoverAnchor,
  CckPopoverContent,
  CckPopoverArrow,
  CckPopoverTitle,
  CckPopoverDescription,
  CckPopoverClose,
] as const;
