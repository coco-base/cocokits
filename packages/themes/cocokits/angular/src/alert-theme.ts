import { Directive, forwardRef, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type AlertOptions = CocokitsThemeConfig['components']['alert'];

/** The `variant` values of the cocokits theme. */
export type CckAlertVariant = AlertOptions['variant']['values'][number];
/** The `color` values of the cocokits theme. */
export type CckAlertColor = AlertOptions['color']['values'][number];
/** The `size` values of the cocokits theme. */
export type CckAlertSize = AlertOptions['size']['values'][number];

/**
 * The cocokits theme options of the Alert. It sits on the same element as the base component (`cck-alert`) and
 * provides the values to it; the base renders the `data-*` attributes. Each option resolves in order: the input,
 * then the `provideCckTheme` override, then the config default; `null` removes the attribute. The theme needs
 * `provideCckTheme`; without it no theme attribute renders.
 *
 * The Alert has no hover, focus or pressed look: it is a message, not a control.
 *
 * @example
 * <cck-alert variant="solid" color="danger" size="sm">...</cck-alert>
 * @cckPart root
 */
@Directive({
  selector: 'cck-alert',
  host: {
    '[attr.variant]': 'null',
    '[attr.color]': 'null',
    '[attr.size]': 'null',
  },
  providers: [
    provideThemeOptions(
      'alert',
      forwardRef(() => CckAlertTheme),
      (theme: CckAlertTheme) => ({ variant: theme.variant, color: theme.color, size: theme.size }),
    ),
  ],
})
export class CckAlertTheme {
  /**
   * Look of the box: a tinted fill, a full fill or a border.
   */
  readonly variant = input<CckAlertVariant | null>();
  /**
   * Color family, rendered as `data-cck-color`.
   */
  readonly color = input<CckAlertColor | null>();
  /**
   * Padding and gaps. The text is smaller in sm, the icon is larger in lg.
   */
  readonly size = input<CckAlertSize | null>();
}
