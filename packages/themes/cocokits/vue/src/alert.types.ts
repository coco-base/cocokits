import type { AlertRootProps as BaseAlertRootProps } from '@cocokits/vue/alert';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type AlertOptions = CocokitsThemeConfig['components']['alert'];

/** The `variant` values of the cocokits theme. */
export type AlertVariant = AlertOptions['variant']['values'][number];
/** The `color` values of the cocokits theme. */
export type AlertColor = AlertOptions['color']['values'][number];
/** The `size` values of the cocokits theme. */
export type AlertSize = AlertOptions['size']['values'][number];

/**
 * Props of the cocokits AlertRoot. It renders a `<div>` with `role="alert"` by default, and supplies `variant`,
 * `color` and `size` to it. Each option resolves as own option, then `ThemeProvider` override, then config default;
 * `null` removes the attribute. The Alert has no hover, focus or pressed look: it is a message, not a control.
 *
 * @example
 * <AlertRoot variant="solid" color="danger" size="sm">...</AlertRoot>
 * @cckPart root
 */
export interface AlertRootProps extends BaseAlertRootProps {
  /**
   * Look of the box: a tinted fill, a full fill or a border.
   */
  readonly variant?: AlertVariant | null | undefined;
  /**
   * Color family, rendered as `data-cck-color`.
   */
  readonly color?: AlertColor | null | undefined;
  /**
   * Padding and gaps. The text is smaller in sm, the icon is larger in lg.
   */
  readonly size?: AlertSize | null | undefined;
}
