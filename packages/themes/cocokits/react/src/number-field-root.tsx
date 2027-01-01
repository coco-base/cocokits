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

/** The `stepperLayout` values of the cocokits theme. */
export type NumberFieldStepperLayout = NumberFieldOptions['stepperLayout']['values'][number];

/** Props of the themed {@link NumberField.Root}: the base props plus the cocokits `size` and `stepperLayout`. */
export interface NumberFieldRootProps extends BaseNumberFieldRootProps {
  /**
   * Height, padding and size of the stepper icons. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: NumberFieldSize | null | undefined;
  /**
   * Where the steppers sit: `split` around the input in DOM order, or `stacked`, Increment over Decrement, at the end
   * of the field. Not inherited from a `FormField`; `null` removes it.
   */
  readonly stepperLayout?: NumberFieldStepperLayout | null | undefined;
}

function ThemedNumberFieldRoot({ size, stepperLayout, ...props }: NumberFieldRootProps): ReactElement {
  const field = useContext(FormFieldThemeContext);
  const resolved = resolveInheritedValue(size, field.size);
  return (
    <ThemeOptionsProvider componentName="number-field" options={{ size: resolved, stepperLayout }}>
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
 * The cocokits Number field root. It renders the base root and supplies `size` and `stepperLayout` to it, which
 * render `data-size` and `data-stepper-layout`; the theme sizes the box, the text and the stepper icons from `size`
 * and places the steppers from `stepperLayout`. `size` resolves in order: the prop, then the size of the `FormField`
 * around it, then the `ThemeProvider` override, then the config default; `stepperLayout` is not inherited from the
 * `FormField`. `null` removes an attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <NumberField.Root size="lg" stepperLayout="stacked" defaultValue={1}>
 *   <NumberField.Input aria-label="Quantity" />
 * </NumberField.Root>
 * @cckPart root
 */
export const NumberFieldRoot: NumberFieldRootComponent = Object.assign(ThemedNumberFieldRoot, {
  displayName: 'NumberField.Root',
});
