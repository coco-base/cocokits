'use client';

import { useMemo, type ReactElement } from 'react';
import {
  ToggleGroup as BaseToggleGroup,
  type ToggleGroupProps as BaseToggleGroupProps,
} from '@cocokits/react/toggle-group';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { ToggleGroupThemeContext } from './theme-contexts';

type ToggleGroupOptions = CocokitsThemeConfig['components']['toggle-group'];

/** The `variant` values of the cocokits theme. */
export type ToggleGroupVariant = ToggleGroupOptions['variant']['values'][number];
/** The `size` values of the cocokits theme. */
export type ToggleGroupSize = ToggleGroupOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type ToggleGroupColor = ToggleGroupOptions['color']['values'][number];

/**
 * Props of the themed {@link ToggleGroup}: the base props plus the three cocokits options.
 *
 * @typeParam T - The type of the value of one Toggle. The default is `string`.
 * @typeParam M - The type of `multiple`. The default is `false`.
 */
export interface ToggleGroupProps<T extends string = string, M extends boolean = false> extends BaseToggleGroupProps<
  T,
  M
> {
  /**
   * Look of the group: `segmented` (the Toggles in one box, default) or `joined` (outline buttons that touch, with
   * no box). Its Toggles do not take it.
   */
  readonly variant?: ToggleGroupVariant | null | undefined;
  /**
   * Size of the group box and of the Toggles that set none of their own.
   */
  readonly size?: ToggleGroupSize | null | undefined;
  /**
   * Color family of the Toggles that set none of their own, rendered as `data-cck-color`.
   */
  readonly color?: ToggleGroupColor | null | undefined;
}

function ThemedToggleGroup<T extends string = string, M extends boolean = false>({
  variant,
  size,
  color,
  ...props
}: ToggleGroupProps<T, M>): ReactElement {
  const parent = useMemo(() => ({ size, color }), [size, color]);
  return (
    <ToggleGroupThemeContext value={parent}>
      <ThemeOptionsProvider componentName="toggle-group" options={{ variant, size, color }}>
        <BaseToggleGroup<T, M> {...props} />
      </ThemeOptionsProvider>
    </ToggleGroupThemeContext>
  );
}

/** The themed {@link ToggleGroup} component and its `displayName`. */
interface ToggleGroupComponent {
  <T extends string = string, M extends boolean = false>(props: ToggleGroupProps<T, M>): ReactElement;
  displayName: string;
}

/**
 * The cocokits ToggleGroup. It renders the base group and supplies `variant`, `size` and `color` to it, which render the
 * `data-*` attributes on the root. `size` and `color` are inherited: a `Toggle` that sets none of its own takes the
 * one of its group; `variant` is the group's own look. Each option resolves in order: the prop, then the
 * `ThemeProvider` override, then the config default (`segmented` for `variant`, none for the others); `null` removes
 * the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <ToggleGroup multiple size="lg" color="info" aria-label="Text style">
 *   <Toggle value="bold">Bold</Toggle>
 *   <Toggle value="italic">Italic</Toggle>
 * </ToggleGroup>
 * @cckPart root
 */
export const ToggleGroup: ToggleGroupComponent = Object.assign(ThemedToggleGroup, { displayName: 'ToggleGroup' });
