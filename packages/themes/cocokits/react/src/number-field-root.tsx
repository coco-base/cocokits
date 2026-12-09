'use client';

import { useContext, type ReactElement } from 'react';
import {
  NumberField as BaseNumberField,
  type NumberFieldRootProps as BaseNumberFieldRootProps,
} from '@cocokits/react/number-field';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { FormFieldThemeContext } from './theme-contexts';

type NumberFieldOptions = CocokitsThemeConfig['components']['number-field'];

/** The `size` values of the cocokits theme. */
export type NumberFieldSize = NumberFieldOptions['size']['values'][number];

/** Props of the themed {@link NumberField.Root}: the base props plus the cocokits `size`. */
export interface NumberFieldRootProps extends BaseNumberFieldRootProps {
  /**
   * Height, padding, text and stepper icons. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: NumberFieldSize | null | undefined;
}

function ThemedNumberFieldRoot({ size, ...props }: NumberFieldRootProps): ReactElement {
  const field = useContext(FormFieldThemeContext);
  const resolved = resolveInheritedValue(size, field.size);
  return (
    <ThemeOptionsProvider componentName="number-field" options={{ size: resolved }}>
      <BaseNumberField.Root {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link NumberField.Root} component and its `displayName`. */
export interface NumberFieldRootComponent {
  (props: NumberFieldRootProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Number field root. It renders the base root and supplies `size` to it, which renders `data-size`; the
 * theme sizes the box, the text and the stepper icons from it. The option resolves in order: the prop, then the size
 * of the `FormField` around it, then the `ThemeProvider` override, then the config default; `null` removes the
 * attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <NumberField.Root size="lg" defaultValue={1}>
 *   <NumberField.Input aria-label="Quantity" />
 * </NumberField.Root>
 * @cckPart root
 */
export const NumberFieldRoot: NumberFieldRootComponent = Object.assign(ThemedNumberFieldRoot, {
  displayName: 'NumberField.Root',
});
