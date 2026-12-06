import { CckCollapsible } from './collapsible';
import { CckCollapsibleContent } from './collapsible-content';
import { CckCollapsibleIndicator } from './collapsible-indicator';
import { CckCollapsibleTrigger } from './collapsible-trigger';

export { CckCollapsible } from './collapsible';
export { CckCollapsibleContent } from './collapsible-content';
export { CckCollapsibleIndicator } from './collapsible-indicator';
export { CckCollapsibleTrigger } from './collapsible-trigger';

/**
 * Everything you need to write a Collapsible in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckCollapsibleImports]
 */
export const CckCollapsibleImports = [
  CckCollapsible,
  CckCollapsibleTrigger,
  CckCollapsibleIndicator,
  CckCollapsibleContent,
] as const;
