'use client';

import { isValidElement, useRef, useState, type ReactElement, type Ref } from 'react';
import { formFieldStateAttrs } from '@cocokits/machines/form-field';
import {
  formatNumberFieldValue,
  getNumberFieldProps,
  numberFieldAnatomy,
  type NumberFieldRules,
  type NumberFieldSteps,
} from '@cocokits/machines/number-field';
import { toReactProps, useFormParticipation, useLocale, useThemeAttrs } from '@cocokits/react-core';
import { useFormFieldContext } from '../internal/form-field-context';
import { FormHiddenInputs } from '../internal/form-hidden-inputs';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderContainerRoot } from '../internal/render-container-root';
import { useControllableState } from '../internal/use-controllable-state';
import { useControlHandle } from '../internal/use-control-handle';
import { useControlClaim, useControlReport } from '../internal/use-field-control';
import { useFocusedFact } from '../internal/use-focused-fact';
import { useMergedRef } from '../internal/use-merged-ref';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { NumberFieldContext, type NumberFieldContextValue } from './number-field-context';
import { useNumberFieldConfig } from './number-field-config';
import type {
  NumberFieldChangeDetails,
  NumberFieldPart,
  NumberFieldRenderProps,
  NumberFieldRootProps,
} from './number-field.types';
import { useNumberFieldActions } from './use-number-field-actions';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = [...formFieldStateAttrs, 'role'];

const NAME_FIX =
  'Put the field in a FormField with a Label, or add an aria-label, or an aria-labelledby that points to an element with text, to NumberField.Input.';

function NumberFieldRootImpl({
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step,
  largeStep,
  formatOptions,
  locale,
  labels,
  name,
  form,
  id,
  disabled,
  readOnly,
  required,
  invalid,
  pending,
  touched,
  dirty,
  submitted,
  hidden,
  'aria-describedby': ariaDescribedBy,
  render,
  ref,
  children,
  ...rest
}: NumberFieldRootProps): ReactElement {
  const themeAttrs = useThemeAttrs(numberFieldAnatomy);
  const field = useFormFieldContext();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const [mountValue] = useState(() => value ?? defaultValue ?? null);
  const [current, setValue] = useControllableState<number | null, NumberFieldChangeDetails>({
    value,
    defaultValue: defaultValue ?? null,
    onChange: onValueChange,
    name: 'NumberField value',
  });
  const resolvedLocale = useLocale(locale);
  const config = useNumberFieldConfig({ labels });
  const rules: NumberFieldRules & NumberFieldSteps = {
    min,
    max,
    formatOptions,
    locale: resolvedLocale,
    step,
    largeStep,
  };

  const [draftState, setDraftState] = useState<string | null>(null);
  const draft = useRef<string | null>(null);
  const [touchedState, setTouchedState] = useState(false);
  const [dirtyState, setDirtyState] = useState(false);
  // A blocked submit: the browser found the hidden input invalid. The field then counts as invalid and submitted.
  const [blocked, setBlocked] = useState(false);
  const primary = useControlClaim(
    field,
    inputRef,
    'This field gets no generated id and no description from the field, and its state does not reach the field.',
  );

  const setDraft = (text: string | null): void => {
    draft.current = text;
    setDraftState(text);
  };

  const participation = useFormParticipation({
    elementRef: inputRef,
    getValue: () => draft.current ?? formatNumberFieldValue(current, rules),
    onReset: (event) => {
      setDraft(null);
      setTouchedState(false);
      setDirtyState(false);
      setBlocked(false);
      setValue(mountValue, { reason: 'form-reset', event });
    },
  });

  const isDisabled = disabled === true || participation.fieldsetDisabled;
  const [focused, setFocused] = useFocusedFact(field, isDisabled, inputRef);

  const parts = getNumberFieldProps(
    {
      ...rules,
      value: current,
      labels: config.labels,
      form,
      id,
      name,
      disabled: isDisabled,
      readOnly,
      required,
      invalid: invalid === true || blocked,
      pending,
      touched: touched ?? touchedState,
      dirty: dirty ?? dirtyState,
      submitted: (submitted ?? participation.submitted) || blocked,
      focused,
      hidden,
      ariaDescribedBy,
    },
    field ? { ids: primary ? field.ids : undefined, state: field.own } : undefined,
  );
  useControlReport(field, inputRef, primary, parts.control);
  useUnnamedWarning('NumberField', inputRef, { fix: NAME_FIX });

  const actions = useNumberFieldActions({
    state: { value: current, rules, stepLocked: parts.stepLocked },
    setValue: (next, details) => {
      setBlocked(false);
      setValue(next, details);
    },
    draft,
    setDraft,
    markDirty: () => {
      setDirtyState(true);
    },
    inputRef,
  });

  const focusInput = (options?: FocusOptions): void => {
    inputRef.current?.focus(options);
  };
  // Clears the facts the field tracks. The number and the text stay, and nobody is told about a change.
  const reset = (): void => {
    setTouchedState(false);
    setDirtyState(false);
    setBlocked(false);
    participation.clearSubmitted();
  };
  const handleRef = useControlHandle({ reset, focus: focusInput });
  const rootRef = useMergedRef<HTMLElement>(ref, elementRef, handleRef);

  const context: NumberFieldContextValue = {
    parts,
    theme: themeAttrs,
    inputRef,
    text: draftState ?? parts.input.value,
    isEditAllowed: actions.isEditAllowed,
    onType: setDraft,
    onInputFocus: () => {
      setFocused(true);
    },
    onInputBlur: (event) => {
      actions.commit('input-blur', event);
      setFocused(false);
      setTouchedState(true);
    },
    onKeyDown: actions.onKeyDown,
    step: actions.step,
    focusInput,
  };

  const onInvalid = (): void => {
    setBlocked(true);
    // The browser focuses the invalid input right after the event, so the visible input takes the focus back after it.
    focusInput();
    setTimeout(focusInput, 0);
  };

  const props = mergeProps(
    {
      ...themeAttrs.root,
      ...toReactProps(parts.root),
      ref: rootRef,
      children: (
        <NumberFieldContext value={context}>
          {children}
          <FormHiddenInputs input={parts.formInput} multiple={false} form={form} onInvalid={onInvalid} />
        </NumberFieldContext>
      ),
    },
    withoutReserved(rest, RESERVED),
  ) as unknown as NumberFieldRenderProps;
  return renderContainerRoot<NumberFieldRenderProps, undefined>(render, props, undefined);
}

/**
 * The group that holds the input and the buttons of a Number field. It renders a `<div role="group">`, the box when the field
 * stands alone, and the hidden input for forms. It holds the number, the limits and the format.
 *
 * The number is `number | null` and changes when the user commits (the input loses focus, Enter, a step), never at
 * each key. Control it with `value` and `onValueChange`, or set `defaultValue` and let the field keep it. A change that
 * you do not take is undone. The input shows the number in the format of the `locale`, with `formatOptions` for a
 * currency, a percent or a unit.
 *
 * The field takes part in native forms. With `name`, `FormData` has the raw number (`1234.5`). With `required`, the
 * form does not submit while the field is empty. A form reset restores the start number. Enter commits, and submits a
 * form that has a submit button.
 *
 * Inside a `FormField`, the input is the control of the field: the `Label` names it, and the hints and errors of the
 * field describe it. The facts of the field are `data-*` attributes on the root.
 *
 * @example
 * <NumberField.Root defaultValue={2} min={1} max={10}>
 *   <NumberField.Decrement />
 *   <NumberField.Input aria-label="Quantity" />
 *   <NumberField.Increment />
 * </NumberField.Root>
 * @cckPart root
 * @param props - The NumberField.Root props.
 * @returns The rendered group.
 */
export const NumberFieldRoot: NumberFieldPart<NumberFieldRootProps> = Object.assign(NumberFieldRootImpl, {
  displayName: 'NumberField.Root',
});
