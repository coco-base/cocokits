import { Collapsible as BaseCollapsible } from '@cocokits/react/collapsible';
import { CollapsibleRoot, type CollapsibleRootComponent } from './collapsible-root';

/** The cocokits {@link Collapsible} parts: the themed `Root` and the base `Trigger`, `Indicator` and `Content`. */
interface CollapsibleNamespace {
  readonly Root: CollapsibleRootComponent;
  readonly Trigger: typeof BaseCollapsible.Trigger;
  readonly Indicator: typeof BaseCollapsible.Indicator;
  readonly Content: typeof BaseCollapsible.Content;
}

/**
 * The cocokits Collapsible as a namespace: the themed `Collapsible.Root` and the base `Collapsible.Trigger`,
 * `Collapsible.Indicator` and `Collapsible.Content`, which the theme styles through the option of the root.
 */
export const Collapsible: CollapsibleNamespace = {
  Root: CollapsibleRoot,
  Trigger: BaseCollapsible.Trigger,
  Indicator: BaseCollapsible.Indicator,
  Content: BaseCollapsible.Content,
};
