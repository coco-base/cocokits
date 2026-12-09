'use client';

import type { ReactElement } from 'react';
import {
  Collapsible as BaseCollapsible,
  type CollapsibleRootProps as BaseCollapsibleRootProps,
} from '@cocokits/react/collapsible';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type CollapsibleOptions = CocokitsThemeConfig['components']['collapsible'];

/** The `togglePosition` values of the cocokits theme. */
export type CollapsibleTogglePosition = CollapsibleOptions['togglePosition']['values'][number];

/** The cocokits option of the themed {@link Collapsible.Root}. */
interface CollapsibleThemeProps {
  /**
   * Whether the indicator follows the label or precedes it, in the writing direction.
   */
  readonly togglePosition?: CollapsibleTogglePosition | null | undefined;
}

/** Props of the themed {@link Collapsible.Root}: the base props plus the cocokits option. */
export type CollapsibleRootProps = BaseCollapsibleRootProps & CollapsibleThemeProps;

function ThemedCollapsibleRoot({ togglePosition, ...props }: CollapsibleRootProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="collapsible" options={{ togglePosition }}>
      <BaseCollapsible.Root {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link Collapsible.Root} component and its `displayName`. */
export interface CollapsibleRootComponent {
  (props: CollapsibleRootProps): ReactElement | null;
  displayName: string;
}

/**
 * The cocokits Collapsible root. It renders the base Collapsible root and supplies `togglePosition` to it, which
 * renders `data-toggle-position` on the root. The option resolves in order: the prop, then the `ThemeProvider`
 * override, then the config default; `null` removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Collapsible.Root togglePosition="before">
 *   <Collapsible.Trigger>Details <Collapsible.Indicator /></Collapsible.Trigger>
 *   <Collapsible.Content>More details.</Collapsible.Content>
 * </Collapsible.Root>
 * @cckPart root
 */
export const CollapsibleRoot: CollapsibleRootComponent = Object.assign(ThemedCollapsibleRoot, {
  displayName: 'Collapsible.Root',
});
