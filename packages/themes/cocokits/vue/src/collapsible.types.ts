import type { CollapsibleRootProps as BaseCollapsibleRootProps } from '@cocokits/vue/collapsible';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type CollapsibleOptions = CocokitsThemeConfig['components']['collapsible'];

/** The `togglePosition` values of the cocokits theme. */
export type CollapsibleTogglePosition = CollapsibleOptions['togglePosition']['values'][number];

/**
 * Props of the cocokits CollapsibleRoot. It renders the base CollapsibleRoot and supplies `togglePosition` to it,
 * which renders `data-toggle-position` on the root. The option resolves as own option, then `ThemeProvider`
 * override, then config default; `null` removes the attribute. Bind the state with `v-model:open`; native
 * attributes and listeners fall through to the base.
 *
 * @example
 * <CollapsibleRoot v-model:open="open" toggle-position="before">
 *   <CollapsibleTrigger>Details <CollapsibleIndicator /></CollapsibleTrigger>
 *   <CollapsibleContent>More details.</CollapsibleContent>
 * </CollapsibleRoot>
 * @cckPart root
 */
export interface CollapsibleRootProps extends BaseCollapsibleRootProps {
  /**
   * Whether the indicator follows the label or precedes it, in the writing direction.
   */
  readonly togglePosition?: CollapsibleTogglePosition | null | undefined;
}
