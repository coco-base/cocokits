'use client';

import {
  isValidElement,
  useEffect,
  useRef,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
} from 'react';
import { formFieldStateAttrs } from '@cocokits/machines/form-field';
import { applyNumberFieldEdit } from '@cocokits/machines/number-field';
import { toReactProps } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { heardBlurProps } from '../internal/use-focused-fact';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { useNumberFieldContext } from './number-field-context';
import type { NumberFieldInputProps, NumberFieldPart, NumberFieldRenderProps } from './number-field.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = [
  ...formFieldStateAttrs,
  'aria-invalid',
  'aria-required',
  'aria-valuenow',
  'aria-valuemin',
  'aria-valuemax',
  'aria-valuetext',
];

/** The machine writes these HTML names; React spells them differently. */
const REACT_NAMES: Readonly<Record<string, string>> = {
  inputmode: 'inputMode',
  spellcheck: 'spellCheck',
  autocorrect: 'autoCorrect',
};

function NumberFieldInputImpl({
  render,
  ref,
  'aria-describedby': describedBy,
  ...rest
}: NumberFieldInputProps): ReactElement {
  const context = useNumberFieldContext('NumberField.Input');
  const { parts, inputRef } = context;
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, inputRef);
  const latest = useRef(context);
  useIsomorphicLayoutEffect(() => {
    latest.current = context;
  });

  // The typing filter needs the native event: React's `onBeforeInput` is built from key events and can not cancel a paste.
  useEffect(() => {
    const element = inputRef.current;
    if (element === null) return undefined;
    const onBeforeInput = (event: InputEvent): void => {
      if (!event.inputType.startsWith('insert')) return;
      const inserted = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';
      const { value, selectionStart, selectionEnd } = element;
      const nextText = applyNumberFieldEdit(
        value,
        selectionStart ?? value.length,
        selectionEnd ?? value.length,
        inserted,
      );
      if (!latest.current.isEditAllowed({ inputType: event.inputType, isComposing: event.isComposing, nextText })) {
        event.preventDefault();
      }
    };
    element.addEventListener('beforeinput', onBeforeInput);
    return () => {
      element.removeEventListener('beforeinput', onBeforeInput);
    };
  }, [inputRef]);

  const machine = Object.fromEntries(
    Object.entries(toReactProps(parts.input)).map(([name, value]) => [REACT_NAMES[name] ?? name, value]),
  );
  const described = [describedBy, parts.input['aria-describedby']].filter(Boolean).join(' ');
  const props = mergeProps(
    {
      ...context.theme.input,
      ...machine,
      value: context.text,
      'aria-describedby': described === '' ? undefined : described,
      ref: mergedRef,
      ...heardBlurProps,
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        context.onType(event.currentTarget.value);
      },
      onFocus: () => {
        context.onInputFocus();
      },
      onBlur: (event: FocusEvent<HTMLInputElement>) => {
        context.onInputBlur(event.nativeEvent);
      },
      onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
        context.onKeyDown(event.nativeEvent);
      },
    },
    withoutReserved(rest, RESERVED),
  ) as unknown as NumberFieldRenderProps;
  return renderElement<NumberFieldRenderProps, undefined>(render, 'input', props, undefined);
}

/**
 * The text input of a Number field. It renders a native `<input type="text" role="spinbutton">` that shows the number
 * in the format of the locale. It is the only tab stop of the field and the control of a `FormField`.
 *
 * While the user types, the input shows the typed text, and a key that can not become a number is refused. The text is
 * committed when the input loses focus and on Enter.
 *
 * Arrow keys add or subtract `step`. Shift with an arrow, Page Up and Page Down use `largeStep`. Home and End jump to
 * `min` and `max` when they are set.
 *
 * Inside a `FormField`, the `Label` names the input. Outside it, add `aria-label` or `aria-labelledby`.
 *
 * @example
 * <NumberField.Input aria-label="Quantity" placeholder="0" />
 * @cckPart input
 * @param props - The NumberField.Input props.
 * @returns The rendered input.
 */
export const NumberFieldInput: NumberFieldPart<NumberFieldInputProps> = Object.assign(NumberFieldInputImpl, {
  displayName: 'NumberField.Input',
});
