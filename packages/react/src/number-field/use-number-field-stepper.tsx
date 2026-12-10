'use client';

import { isValidElement, useCallback, useRef, type ReactElement, type Ref } from 'react';
import { createStepRepeat, numberFieldAnatomy, type NumberFieldDirection } from '@cocokits/machines/number-field';
import { formFieldStateAttrs } from '@cocokits/machines/form-field';
import { toReactProps } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useNumberFieldContext } from './number-field-context';
import type { NumberFieldRenderProps, NumberFieldStepperProps } from './number-field.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = [...formFieldStateAttrs, 'type', 'tabIndex', 'aria-label'];

/**
 * The shared body of the two buttons: the machine props, the default icon and the hold-to-repeat. Internal.
 *
 * @param direction - Which button this is.
 * @param partName - The part, for the error message, such as `NumberField.Increment`.
 * @param props - The part's props.
 * @returns The rendered button.
 */
export function useNumberFieldStepper(
  direction: NumberFieldDirection,
  partName: string,
  { render, ref, children, disabled, ...rest }: NumberFieldStepperProps,
): ReactElement {
  const context = useNumberFieldContext(partName);
  const machine = context.parts[direction];
  const blocked = disabled === true || machine.disabled === true;
  const iconName = usePartIcon(numberFieldAnatomy, direction, children);
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;

  const latest = useRef({ context, blocked });
  useIsomorphicLayoutEffect(() => {
    latest.current = { context, blocked };
  });
  // A ref callback that returns its cleanup: the listeners and timers of a hold are released on removal.
  const repeatRef = useCallback(
    (node: HTMLElement | null) => {
      if (node === null) return undefined;
      return createStepRepeat(node, {
        step: (event) => latest.current.context.step(direction, event),
        focusInput: () => {
          latest.current.context.focusInput();
        },
        isDisabled: () => latest.current.blocked,
      });
    },
    [direction],
  );
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, repeatRef);

  const props = mergeProps(
    {
      ...context.theme[direction],
      ...toReactProps(machine),
      ...(blocked ? { disabled: true, 'data-disabled': '' } : {}),
      children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
      ref: mergedRef,
    },
    withoutReserved(rest, RESERVED),
  ) as unknown as NumberFieldRenderProps;
  return renderElement<NumberFieldRenderProps, undefined>(render, 'button', props, undefined);
}
