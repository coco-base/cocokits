'use client';

import type { ReactElement } from 'react';
import { AlertRoot as BaseAlertRoot, type AlertRootProps as BaseAlertRootProps } from '@cocokits/react/alert';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type AlertOptions = CocokitsThemeConfig['components']['alert'];

/** The `variant` values of the cocokits theme. */
export type AlertVariant = AlertOptions['variant']['values'][number];
/** The `color` values of the cocokits theme. */
export type AlertColor = AlertOptions['color']['values'][number];
/** The `size` values of the cocokits theme. */
export type AlertSize = AlertOptions['size']['values'][number];

/** Props of the themed {@link Alert.Root}: the base props plus the three cocokits options. */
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

function ThemedAlertRoot({ variant, color, size, ...props }: AlertRootProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="alert" options={{ variant, color, size }}>
      <BaseAlertRoot {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link Alert.Root} component and its `displayName`. */
export interface AlertRootComponent {
  (props: AlertRootProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Alert root. It renders the base root, a `<div>` with `role="alert"` by default, and supplies
 * `variant`, `color` and `size` to it; the base renders the `data-*` attributes. Each option resolves in order: the
 * prop, then the `ThemeProvider` override, then the config default; `null` removes the attribute. The theme needs a
 * `ThemeProvider`.
 *
 * @example
 * <Alert.Root variant="solid" color="danger" size="sm">...</Alert.Root>
 * @cckPart root
 */
export const AlertRoot: AlertRootComponent = Object.assign(ThemedAlertRoot, { displayName: 'Alert.Root' });
