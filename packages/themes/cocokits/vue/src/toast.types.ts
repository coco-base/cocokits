import type { ToastViewportProps as BaseToastViewportProps } from '@cocokits/vue/toast';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type ToastOptions = CocokitsThemeConfig['components']['toast'];

/** The `placement` values of the cocokits theme. */
export type ToastPlacement = ToastOptions['placement']['values'][number];

/**
 * Props of the cocokits ToastViewport. It renders the base ToastViewport and supplies `placement` to it, which renders
 * `data-placement` on the viewport. The option resolves as own option, then `ThemeProvider` override, then config
 * default (`bottom-end`); `null` removes the attribute. Native attributes fall through to the base.
 *
 * @example
 * <ToastViewport placement="top-center" />
 * @cckPart viewport
 */
export interface ToastViewportProps extends BaseToastViewportProps {
  /**
   * Where the viewport sits on the screen. It only places the viewport.
   */
  readonly placement?: ToastPlacement | null | undefined;
}
