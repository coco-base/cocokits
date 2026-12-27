'use client';

import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactElement,
  type Ref,
} from 'react';
import { focusOnPress, trackPressStart } from '@cocokits/cdk/focus';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { containsDeep, shouldFocusControl } from '@cocokits/utils';
import {
  formFieldAnatomy,
  formFieldStateAttrs,
  formFieldIds,
  getFormFieldLabelFor,
  getFormFieldProps,
  resolveFormFieldState,
  isSameFormFieldControlState,
  type FormFieldControlState,
} from '@cocokits/machines/form-field';
import {
  FormFieldContext,
  FormFieldLabelContext,
  FormFieldStateContext,
  type FormFieldContextValue,
  type FormFieldLabelContextValue,
} from '../internal/form-field-context';
import { isDevelopment } from '../internal/dev';
import { readZone, withPartIds } from '../internal/field-parts';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import type { FormFieldProps, FormFieldRenderProps, FormFieldState } from './form-field.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The ids of a zone from their JSON key; JSON writes a missing id as `null`. */
const ownIdsOf = (key: string): (string | undefined)[] =>
  (JSON.parse(key) as (string | null)[]).map((id) => id ?? undefined);

function FormFieldImpl({
  label,
  hint,
  leading,
  prefix,
  suffix,
  trailing,
  error,
  render,
  ref,
  children,
  disabled,
  readOnly,
  required,
  invalid,
  hideRequiredMarker,
  id,
  hidden,
  ...rest
}: FormFieldProps): ReactElement {
  const generatedId = useId();
  const fieldId = id === undefined || id === '' ? generatedId : id;
  const [reported, setReported] = useState<FormFieldControlState | undefined>(undefined);
  // After the first commit every control has registered, so a Label without a control can drop its `for`.
  const [settled, setSettled] = useState(false);
  const [inputWrapper, setInputWrapper] = useState<HTMLElement | null>(null);
  const owner = useRef<object | null>(null);
  // The element a press on the box focuses; a function, because a control may draw it again.
  const controlElement = useRef<(() => HTMLElement) | null>(null);

  const claim = useCallback<FormFieldContextValue['claim']>((token, element, pressTarget) => {
    if (owner.current === null) {
      owner.current = token;
      controlElement.current = () => pressTarget?.(element) ?? element;
    }
    return owner.current === token;
  }, []);
  const release = useCallback((token: object): void => {
    if (owner.current !== token) return;
    owner.current = null;
    controlElement.current = null;
    setReported(undefined);
  }, []);
  const report = useCallback((token: object, state: FormFieldControlState): void => {
    if (owner.current === token)
      setReported((previous) => (isSameFormFieldControlState(previous, state) ? previous : state));
  }, []);
  useIsomorphicLayoutEffect(() => {
    setSettled(true);
  }, []);

  const [labelCount, setLabelCount] = useState(0);
  const registerLabel = useCallback((): (() => void) => {
    setLabelCount((count) => count + 1);
    return () => {
      setLabelCount((count) => count - 1);
    };
  }, []);
  const hasLabel = labelCount > 0;
  const [authorLabelId, setLabelId] = useState<string | undefined>(undefined);
  // The ids of the hints and errors come from the props, so the first render and the server render have them.
  // Each zone is read once per change of its prop; the memo keeps the result frozen for the render below.
  const hintZone = useMemo(() => readZone(hint, 'hint'), [hint]);
  const errorZone = useMemo(() => readZone(error, 'error'), [error]);
  const hintKey = JSON.stringify(hintZone.ownIds);
  const errorKey = JSON.stringify(errorZone.ownIds);
  const hasOther = hintZone.hasOther || errorZone.hasOther;
  const warned = useRef(false);
  useEffect(() => {
    if (!hasOther || warned.current || !isDevelopment()) return;
    warned.current = true;
    console.warn(
      'CocoKits: a FormField lists only the Hint and FieldError parts and the plain text put directly in its hint or error zone. Other content there, such as an element, a wrapper or a component, is not listed and does not describe the control.',
    );
  }, [hasOther]);
  const ids = useMemo(
    () => ({
      ...formFieldIds(fieldId, {
        hints: ownIdsOf(hintKey),
        errors: ownIdsOf(errorKey),
      }),
      ...(authorLabelId === undefined ? {} : { label: authorLabelId }),
    }),
    [fieldId, authorLabelId, hintKey, errorKey],
  );
  const own = useMemo(
    () => ({ disabled, readOnly, required, invalid, hideRequiredMarker }),
    [disabled, readOnly, required, invalid, hideRequiredMarker],
  );
  const state = useMemo(() => resolveFormFieldState(own, reported), [own, reported]);
  const control = useMemo<FormFieldContextValue>(
    () => ({ ids, own, claim, release, report, setLabelId, hasLabel, registerLabel, inputWrapper }),
    [ids, own, claim, release, report, hasLabel, registerLabel, inputWrapper],
  );
  const controlId = reported ? getFormFieldLabelFor(reported) : settled ? undefined : ids.control;
  const labelContext = useMemo<FormFieldLabelContextValue>(
    () => ({ required: state.required, hideRequiredMarker: Boolean(hideRequiredMarker), controlId }),
    [state.required, hideRequiredMarker, controlId],
  );

  const [beganOnFocusable] = useState(trackPressStart);
  // A press on the input wrapper belongs to the control: see `shouldFocusControl`. React gives the handler the
  // synthetic event, which has the fields the function reads, with `currentTarget` the wrapper.
  const onInputWrapperPress = (event: MouseEvent<HTMLElement>): void => {
    // React also sends the wrapper the events of a list that is portaled out of it: those are not presses on the box.
    const [target] = event.nativeEvent.composedPath();
    if (target instanceof Node && !containsDeep(event.currentTarget, target)) return;
    // A press that began in a segment and ends beside it clicks the box, but the focus stays in the segment.
    if (beganOnFocusable(event.nativeEvent, event.currentTarget)) return;
    const control = controlElement.current?.();
    if (!control || !shouldFocusControl(event as unknown as globalThis.MouseEvent, control)) return;
    if (event.type === 'mousedown') focusOnPress(event.nativeEvent, event.currentTarget);
    // A segment shows that it has the focus, also a read-only one, for which a browser shows none after a press.
    else if (control.matches('[data-type][role="spinbutton"]')) control.focus({ focusVisible: true });
    else control.focus();
  };

  const parts = getFormFieldProps({ state, fieldId });
  const themeAttrs = useThemeAttrs(formFieldAnatomy);
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const zones = (
    <FormFieldContext value={control}>
      <FormFieldStateContext value={state}>
        <FormFieldLabelContext value={labelContext}>
          {label}
          <div {...themeAttrs.wrapper} {...toReactProps(parts.wrapper)}>
            {leading}
            <div
              ref={setInputWrapper}
              {...themeAttrs.inputWrapper}
              {...toReactProps(parts.inputWrapper)}
              onMouseDown={onInputWrapperPress}
              onClick={onInputWrapperPress}
            >
              {prefix}
              {children}
              {suffix}
            </div>
            {trailing}
          </div>
          <div {...themeAttrs.feedbackWrapper} {...toReactProps(parts.feedbackWrapper)}>
            {withPartIds(hintZone, 'hint', ids.hints)}
            {withPartIds(errorZone, 'error', ids.errors)}
          </div>
        </FormFieldLabelContext>
      </FormFieldStateContext>
    </FormFieldContext>
  );
  const props = mergeProps(
    { ...themeAttrs.root, ...toReactProps(parts.root), ref: mergedRef, children: zones },
    // An empty `id` renders no attribute. The control hides the root too, so only an author `hidden` of `true` is theirs.
    {
      ...withoutReserved(rest, formFieldStateAttrs),
      id: id === '' ? undefined : id,
      hidden: hidden === true ? true : undefined,
    },
  ) as unknown as FormFieldRenderProps;
  // The zones win over the element's own children.
  const element = isValidElement<{ children?: undefined }>(render)
    ? cloneElement(render, { children: undefined })
    : render;
  return renderElement<FormFieldRenderProps, FormFieldState>(element, 'div', props, state);
}

/** The {@link FormField} component and its `displayName`. */
interface FormFieldComponent {
  (props: FormFieldProps): ReactElement;
  displayName: string;
}

/**
 * A label, a control, its zones, its hints and its errors, each in a fixed place. It renders a `<div>`. Native `div`
 * props pass through, and `ref` reaches the element.
 *
 * The `label` comes first. Then come `leading`, the box with `prefix`, the control and `suffix`, and `trailing`.
 * Last come `hint` and `error`, in a feedback wrapper that is always rendered. The order of your props does not
 * change this order.
 *
 * A click on the box, its padding, a prefix or a suffix moves the focus to the control. It does not when the click
 * lands on a link or a button, on a disabled control, or ends a text selection.
 *
 * The field links its CocoKits control for you. The control gets the id `<id>-control`, and the `htmlFor` of the
 * `Label` points at a control that is one element. A control that is a group, such as a Toggle group or a Date field,
 * gets no `htmlFor`. It takes its name from the label through `aria-labelledby`.
 *
 * The ids of the hints and then of the errors follow the `aria-describedby` of the control. A hint or error without
 * an `id` gets `<id>-hint-<n>` or `<id>-error-<n>`. An `id`, `htmlFor` or `aria-describedby` you write wins or comes
 * first.
 *
 * `disabled`, `readOnly`, `required` and `invalid` reach the control. The root has the state of the control as
 * `data-*` attributes, also `touched`, `dirty`, `submitted`, `focused`, `filled` and `pending`.
 *
 * A CocoKits control inside `leading`, `trailing`, `prefix` or `suffix` is not the control of the field. It still
 * takes the state of the field, but the `Label`, the ids and the description stay with the control in the box. Name
 * it with its own `aria-label`.
 *
 * A control that is not a CocoKits control gets none of this. Give it an `id` and the `Label` the same `htmlFor`,
 * and add the ids of the hints to its `aria-describedby`.
 *
 * @example
 * <FormField
 *   label={<Label>Email address</Label>}
 *   hint={<Hint>We never share it.</Hint>}
 *   error={<FieldError>Enter an email address.</FieldError>}
 *   required
 * >
 *   <Input type="email" />
 * </FormField>
 * @cckPart root
 * @param props - The FormField props.
 * @returns The rendered div.
 */
export const FormField: FormFieldComponent = Object.assign(FormFieldImpl, { displayName: 'FormField' });
