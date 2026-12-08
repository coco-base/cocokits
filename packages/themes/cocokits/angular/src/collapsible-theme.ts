import { Directive, forwardRef, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type CollapsibleOptions = CocokitsThemeConfig['components']['collapsible'];

/** The `togglePosition` values of the cocokits theme. */
export type CckCollapsibleTogglePosition = CollapsibleOptions['togglePosition']['values'][number];

/**
 * The cocokits theme option of the Collapsible. It sits on the same element as the base component
 * (`cck-collapsible`) and provides the value to it; the base renders `data-toggle-position` on the root, and the
 * theme lays out the indicator from it. The option resolves in order: the input, then the `provideCckTheme`
 * override, then the config default; `null` removes the attribute. The theme needs `provideCckTheme`; without it
 * no theme attribute renders.
 *
 * @example
 * <cck-collapsible togglePosition="before">
 *   <button cckCollapsibleTrigger>Details <cck-collapsible-indicator /></button>
 *   <cck-collapsible-content>More details.</cck-collapsible-content>
 * </cck-collapsible>
 * @cckPart root
 */
@Directive({
  selector: 'cck-collapsible',
  host: {
    '[attr.toggleposition]': 'null',
  },
  providers: [
    provideThemeOptions(
      'collapsible',
      forwardRef(() => CckCollapsibleTheme),
      (theme: CckCollapsibleTheme) => ({ togglePosition: theme.togglePosition }),
    ),
  ],
})
export class CckCollapsibleTheme {
  /**
   * Whether the indicator follows the label or precedes it, in the writing direction.
   */
  readonly togglePosition = input<CckCollapsibleTogglePosition | null>();
}
