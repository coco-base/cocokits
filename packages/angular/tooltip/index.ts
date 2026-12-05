import { CckTooltip } from './tooltip';
import { CckTooltipArrow } from './tooltip-arrow';
import { CckTooltipContent } from './tooltip-content';
import { CckTooltipDescription, CckTooltipTitle } from './tooltip-text-parts';
import { CckTooltipTrigger } from './tooltip-trigger';

export { CckTooltip } from './tooltip';
export type { TooltipOrigin } from './tooltip-overlay';
export { CckTooltipArrow } from './tooltip-arrow';
export { CCK_TOOLTIP_CONFIG, provideCckTooltipConfig } from './tooltip-config';
export type { CckTooltipConfig } from './tooltip-config';
export { CckTooltipContent } from './tooltip-content';
export { CckTooltipDescription, CckTooltipTitle } from './tooltip-text-parts';
export { CckTooltipTrigger } from './tooltip-trigger';

/**
 * Everything you need to write a Tooltip in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckTooltipImports]
 */
export const CckTooltipImports = [
  CckTooltip,
  CckTooltipTrigger,
  CckTooltipContent,
  CckTooltipArrow,
  CckTooltipTitle,
  CckTooltipDescription,
] as const;
