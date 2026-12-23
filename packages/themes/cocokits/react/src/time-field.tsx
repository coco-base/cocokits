'use client';

import { useContext, type ReactElement } from 'react';
import {
  TimeField as BaseTimeField,
  type TimeFieldRootProps as BaseTimeFieldRootProps,
} from '@cocokits/react/time-field';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { FormFieldThemeContext } from './theme-contexts';

type TimeFieldOptions = CocokitsThemeConfig['components']['time-field'];

/** The `size` values of the cocokits theme. */
export type TimeFieldSize = TimeFieldOptions['size']['values'][number];

/** Props of the themed {@link TimeField.Root}: the base props plus the cocokits `size`. */
export interface TimeFieldRootProps extends BaseTimeFieldRootProps {
  /**
   * Height, padding and text of the field. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: TimeFieldSize | null | undefined;
}

function ThemedTimeFieldRoot({ size, ...props }: TimeFieldRootProps): ReactElement {
  const field = useContext(FormFieldThemeContext);
  return (
    <ThemeOptionsProvider componentName="time-field" options={{ size: resolveInheritedValue(size, field.size) }}>
      <BaseTimeField.Root {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link TimeField.Root} component and its `displayName`. */
export interface TimeFieldRootComponent {
  (props: TimeFieldRootProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Time field root. It renders the base Time field root and supplies `size` to it, which renders `data-size`
 * on the root; the theme sizes the box and the segments from it. The option resolves in order: the prop, then the
 * size of the `FormField` around it, then the `ThemeProvider` override, then the config default; `null` removes the
 * attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <TimeField.Root size="lg" aria-label="Start" defaultValue="2026-12-05T09:30" />
 * @cckPart root
 */
export const TimeFieldRoot: TimeFieldRootComponent = Object.assign(ThemedTimeFieldRoot, {
  displayName: 'TimeField.Root',
});

/** The cocokits {@link TimeField} parts: the themed `Root` and the base `Segment`. */
interface TimeFieldNamespace {
  readonly Root: TimeFieldRootComponent;
  readonly Segment: typeof BaseTimeField.Segment;
}

/**
 * The cocokits Time field as a namespace: the themed `TimeField.Root` and the base `TimeField.Segment`, which the theme
 * styles through the options of the root.
 */
export const TimeField: TimeFieldNamespace = {
  Root: TimeFieldRoot,
  Segment: BaseTimeField.Segment,
};
