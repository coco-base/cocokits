'use client';

import { useContext, type ReactElement } from 'react';
import {
  DateField as BaseDateField,
  type DateFieldRootProps as BaseDateFieldRootProps,
} from '@cocokits/react/date-field';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { FormFieldThemeContext } from './theme-contexts';

type DateFieldOptions = CocokitsThemeConfig['components']['date-field'];

/** The `size` values of the cocokits theme. */
export type DateFieldSize = DateFieldOptions['size']['values'][number];

/** Props of the themed {@link DateField.Root}: the base props plus the cocokits `size`. */
export interface DateFieldRootProps extends BaseDateFieldRootProps {
  /**
   * Height, padding and text of the field. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: DateFieldSize | null | undefined;
}

function ThemedDateFieldRoot({ size, ...props }: DateFieldRootProps): ReactElement {
  const field = useContext(FormFieldThemeContext);
  return (
    <ThemeOptionsProvider componentName="date-field" options={{ size: resolveInheritedValue(size, field.size) }}>
      <BaseDateField.Root {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link DateField.Root} component and its `displayName`. */
export interface DateFieldRootComponent {
  (props: DateFieldRootProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Date field root. It renders the base Date field root and supplies `size` to it, which renders `data-size`
 * on the root; the theme sizes the box and the segments from it. The option resolves in order: the prop, then the
 * size of the `FormField` around it, then the `ThemeProvider` override, then the config default; `null` removes the
 * attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <DateField.Root size="lg" aria-label="Birthday" defaultValue="2026-12-05" />
 * @cckPart root
 */
export const DateFieldRoot: DateFieldRootComponent = Object.assign(ThemedDateFieldRoot, {
  displayName: 'DateField.Root',
});

/** The cocokits {@link DateField} parts: the themed `Root` and the base `Segment`. */
interface DateFieldNamespace {
  readonly Root: DateFieldRootComponent;
  readonly Segment: typeof BaseDateField.Segment;
}

/**
 * The cocokits Date field as a namespace: the themed `DateField.Root` and the base `DateField.Segment`, which the theme
 * styles through the options of the root.
 */
export const DateField: DateFieldNamespace = {
  Root: DateFieldRoot,
  Segment: BaseDateField.Segment,
};
