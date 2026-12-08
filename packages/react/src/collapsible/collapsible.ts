import { CollapsibleContent } from './collapsible-content';
import { CollapsibleIndicator } from './collapsible-indicator';
import { CollapsibleRoot } from './collapsible-root';
import { CollapsibleTrigger } from './collapsible-trigger';
import type {
  CollapsibleContentProps,
  CollapsibleIndicatorProps,
  CollapsiblePart,
  CollapsibleRootProps,
  CollapsibleTriggerProps,
} from './collapsible.types';

/** The shape of the {@link Collapsible} namespace. */
interface CollapsibleNamespace {
  readonly Root: CollapsiblePart<CollapsibleRootProps>;
  readonly Trigger: CollapsiblePart<CollapsibleTriggerProps>;
  readonly Indicator: CollapsiblePart<CollapsibleIndicatorProps>;
  readonly Content: CollapsiblePart<CollapsibleContentProps>;
}

/**
 * The Collapsible parts as a namespace: `Collapsible.Root`, `Collapsible.Trigger`, `Collapsible.Indicator` and
 * `Collapsible.Content`. One button that shows and hides one block of content.
 */
export const Collapsible: CollapsibleNamespace = {
  Root: CollapsibleRoot,
  Trigger: CollapsibleTrigger,
  Indicator: CollapsibleIndicator,
  Content: CollapsibleContent,
};
