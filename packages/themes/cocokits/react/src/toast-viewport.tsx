'use client';

import type { ReactElement } from 'react';
import { Toast as BaseToast, type ToastViewportProps as BaseToastViewportProps } from '@cocokits/react/toast';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type ToastOptions = CocokitsThemeConfig['components']['toast'];

/** The `placement` values of the cocokits theme. */
export type ToastPlacement = ToastOptions['placement']['values'][number];

/** Props of the themed {@link Toast.Viewport}: the base props plus the cocokits `placement`. */
export interface ToastViewportProps extends BaseToastViewportProps {
  /**
   * Where the viewport sits on the screen. It only places the viewport.
   */
  readonly placement?: ToastPlacement | null | undefined;
}

function ThemedToastViewport({ placement, ...props }: ToastViewportProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="toast" options={{ placement }}>
      <BaseToast.Viewport {...props} />
    </ThemeOptionsProvider>
  );
}

/**
 * The cocokits Toast viewport. It renders the base viewport and supplies `placement` to it, which renders
 * `data-placement` on the viewport. The option resolves in order: the prop, then the `ThemeProvider` override, then
 * the config default (`bottom-end`); `null` removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Toast.Viewport placement="top-center" />
 * @cckPart viewport
 */
export const ToastViewport: ((props: ToastViewportProps) => ReactElement) & { displayName: string } = Object.assign(
  ThemedToastViewport,
  { displayName: 'Toast.Viewport' },
);
