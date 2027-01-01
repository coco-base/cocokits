'use client';

import { useContext, type ReactElement } from 'react';
import { Toggle as BaseToggle, type ToggleProps as BaseToggleProps } from '@cocokits/react/toggle';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { ToggleGroupThemeContext } from './theme-contexts';

type ToggleOptions = CocokitsThemeConfig['components']['toggle'];

/** The `variant` values of the cocokits theme. */
export type ToggleVariant = ToggleOptions['variant']['values'][number];
/** The `color` values of the cocokits theme. */
export type ToggleColor = ToggleOptions['color']['values'][number];
/** The `size` values of the cocokits theme. */
export type ToggleSize = ToggleOptions['size']['values'][number];

/** Props of the themed {@link Toggle}: the base props plus the three cocokits options. */
export interface ToggleProps extends BaseToggleProps {
  /**
   * Look of the button: a bordered button, or no border and no fill at rest.
   */
  readonly variant?: ToggleVariant | null | undefined;
  /**
   * Color family of the pressed state, rendered as `data-cck-color`.
   */
  readonly color?: ToggleColor | null | undefined;
  /**
   * Height, padding and icon size.
   */
  readonly size?: ToggleSize | null | undefined;
}

function ThemedToggle({ variant, color, size, ...props }: ToggleProps): ReactElement {
  const group = useContext(ToggleGroupThemeContext);
  return (
    <ThemeOptionsProvider
      componentName="toggle"
      options={{
        variant,
        color: resolveInheritedValue(color, group.color),
        size: resolveInheritedValue(size, group.size),
      }}
    >
      <BaseToggle {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link Toggle} component and its `displayName`. */
interface ToggleComponent {
  (props: ToggleProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Toggle. It renders the base Toggle and supplies `variant`, `color` and `size` to it, which renders
 * the `data-*` attributes. `color` and `size` resolve in order: the prop, then the one of the `ToggleGroup` around
 * it, then the `ThemeProvider` override, then the config default; `variant` has no group value. `null` removes the
 * attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Toggle variant="basic" color="info" size="lg">Bold</Toggle>
 * @cckPart root
 */
export const Toggle: ToggleComponent = Object.assign(ThemedToggle, { displayName: 'Toggle' });
