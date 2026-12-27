'use client';

import {
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
} from 'react';
import type { FormFieldControlContext } from '@cocokits/machines/form-field';
import {
  TOGGLE_GROUP_NAME_WARNING,
  getToggleGroupProps,
  isSameToggleGroupItems,
  isSameToggleGroupValue,
  isToggleGroupValueShapeValid,
  toggleGroupAnatomy,
  transitionToggleGroup,
  type ToggleGroupEvent,
  type ToggleGroupItem,
  type ToggleGroupState as MachineState,
} from '@cocokits/machines/toggle-group';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { sortByDomOrder } from '@cocokits/utils';
import { composeEventHandlers } from '../internal/compose-event-handlers';
import { isDevelopment } from '../internal/dev';
import { FormFieldContext, useFormFieldContext } from '../internal/form-field-context';
import { FormHiddenInputs } from '../internal/form-hidden-inputs';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import {
  ToggleGroupContext,
  type ToggleGroupContextValue,
  type ToggleGroupRegistration,
} from '../internal/toggle-group-context';
import { useControlClaim, useControlReport } from '../internal/use-field-control';
import { useControllableState } from '../internal/use-controllable-state';
import { heardBlurProps, useMissedBlur } from '../internal/use-focused-fact';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { useToggleGroupConfig } from './toggle-group-config';
import type {
  ToggleGroupChangeDetails,
  ToggleGroupProps,
  ToggleGroupRenderProps,
  ToggleGroupState,
  ToggleGroupValueOf,
} from './toggle-group.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** What the group holds: a text or `null` while single, a list while `multiple`. */
type Value = string | readonly string[] | null;

/** The value at mount: the controlled value (`null` included), else the default. */
const startValue = (value: Value | undefined, defaultValue: Value | undefined): Value | undefined =>
  value !== undefined ? value : defaultValue;

/** The empty list of a `multiple` group; one list, so it is the same in every render. */
const EMPTY_LIST: readonly string[] = [];

/** The rendered props send nothing: the key handler sends through `dispatch`. */
const ignore = (): void => undefined;

function ToggleGroupImpl<T extends string = string, M extends boolean = false>({
  value: valueProp,
  defaultValue,
  onValueChange,
  multiple,
  disallowEmpty: disallowEmptyProp,
  orientation,
  loop = true,
  disabled = false,
  name,
  form,
  required = false,
  touched,
  submitted: submittedProp,
  id: idProp,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  render,
  ref,
  children,
  ...rest
}: ToggleGroupProps<T, M>): ReactElement {
  const field = useFormFieldContext();
  const elementRef = useRef<HTMLElement | null>(null);
  const themeAttrs = useThemeAttrs(toggleGroupAnatomy).root;
  const { disallowEmpty } = useToggleGroupConfig({ disallowEmpty: disallowEmptyProp });
  const isMultiple = multiple === true;
  // No value reads as the empty value of the current mode: `multiple` can change after mount.
  const emptyValue = isMultiple ? EMPTY_LIST : null;
  const [mountValue] = useState(() => startValue(valueProp, defaultValue));
  // What a form reset restores.
  const resetValue = mountValue ?? emptyValue;
  const [value, setValue] = useControllableState<Value | undefined, ToggleGroupChangeDetails>({
    value: valueProp,
    defaultValue: mountValue,
    onChange: (next, details) => {
      onValueChange?.(next as ToggleGroupValueOf<T, M>, details);
    },
    name: '<ToggleGroup value>',
  });
  // Set when the focus leaves the group; a `touched` you pass wins.
  const [touchedState, setTouchedState] = useState(false);
  // Set when the owner form was submitted or a hidden input blocked it; a form reset clears it.
  const [submittedState, setSubmittedState] = useState(false);
  const [items, setItems] = useState<readonly ToggleGroupItem[]>([]);
  // A disabling `fieldset` disables every Toggle, so it disables the group.
  const [fieldsetDisabled, setFieldsetDisabled] = useState(false);
  const [mounted, setMounted] = useState(false);
  // A mutable set the Toggles fill in their layout effects; state, not a ref, so the key handler can read it.
  const [registry] = useState(() => new Set<() => ToggleGroupRegistration>());
  const lastReset = useRef<Event | null>(null);

  const primary = useControlClaim(
    field,
    elementRef,
    'This group gets no generated id and no description from the field, and its state does not reach the field.',
  );
  const fieldContext = useMemo<FormFieldControlContext | undefined>(
    () => (field ? { ids: primary ? field.ids : undefined, state: field.own, hasLabel: field.hasLabel } : undefined),
    [field, primary],
  );

  const current = value ?? emptyValue;
  // Read by the reset, which a timer calls after the commit it was made in.
  const latest = useRef(current);
  useIsomorphicLayoutEffect(() => {
    latest.current = current;
  });
  const shapeValid = isToggleGroupValueShapeValid({ value: current, multiple: isMultiple });
  useEffect(() => {
    if (!isDevelopment() || shapeValid) return;
    console.error(
      `CocoKits: the value of a ToggleGroup ${isMultiple ? 'with multiple must be a list' : 'without multiple must be a text or null'}. It presses no Toggle.`,
    );
  }, [shapeValid, isMultiple]);

  const machineState = useMemo<MachineState>(
    () => ({
      value: current,
      multiple: isMultiple,
      disallowEmpty,
      items,
      name: name === '' ? undefined : name,
      disabled: disabled || fieldsetDisabled,
      required,
      touched: touched ?? touchedState,
      submitted: submittedProp ?? submittedState,
      orientation,
      loop,
      mounted,
      id: idProp === '' ? undefined : idProp,
      ariaLabel,
      ariaLabelledBy,
      ariaDescribedBy,
    }),
    [
      current,
      isMultiple,
      disallowEmpty,
      items,
      name,
      disabled,
      fieldsetDisabled,
      required,
      touched,
      touchedState,
      submittedProp,
      submittedState,
      orientation,
      loop,
      mounted,
      idProp,
      ariaLabel,
      ariaLabelledBy,
      ariaDescribedBy,
    ],
  );

  const getRegistration = (match: (entry: ToggleGroupRegistration) => boolean): ToggleGroupRegistration | undefined => {
    for (const read of registry) {
      const entry = read();
      if (match(entry)) return entry;
    }
    return undefined;
  };

  // The registered Toggles in document order. Set only when it differs, so it never loops.
  const refresh = useCallback((): void => {
    const registrations = [...registry].map((read) => read());
    const byElement = new Map(
      registrations.flatMap((entry) => (entry.element ? [[entry.element, entry] as const] : [])),
    );
    const ordered = sortByDomOrder([...byElement.keys()]).flatMap((element) => byElement.get(element) ?? []);
    const next = ordered.map((entry): ToggleGroupItem => ({ value: entry.value, disabled: entry.disabled }));
    setItems((previous) => (isSameToggleGroupItems(previous, next) ? previous : next));
    setFieldsetDisabled(registrations.length > 0 && registrations.every((entry) => entry.fieldsetDisabled));
  }, [registry]);

  const register = useCallback(
    (read: () => ToggleGroupRegistration): (() => void) => {
      registry.add(read);
      refresh();
      return () => {
        registry.delete(read);
        refresh();
      };
    },
    [registry, refresh],
  );

  // After every commit: a moved or re-enabled Toggle changes no state the group tracks. The Toggles register
  // first, so `mounted` turns on once they are known.
  useIsomorphicLayoutEffect(() => {
    refresh();
    setMounted(true);
  });

  useMissedBlur(elementRef);

  // The rendered props send nothing; the key handler sends through `dispatch`.
  const parts = getToggleGroupProps(machineState, ignore, fieldContext);
  const { named } = parts;
  useEffect(() => {
    if (!isDevelopment() || named) return undefined;
    // After the Label of the field has registered.
    const frame = requestAnimationFrame(() => {
      console.warn(TOGGLE_GROUP_NAME_WARNING);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [named]);

  const submit = useCallback((): void => {
    setSubmittedState(true);
  }, []);

  const reset = useCallback(
    (event: Event | null): void => {
      // Every Toggle of the group reports the same reset; the group answers it once.
      if (event !== null && lastReset.current === event) return;
      lastReset.current = event;
      setTouchedState(false);
      setSubmittedState(false);
      if (!isSameToggleGroupValue(latest.current, resetValue)) setValue(resetValue, { reason: 'form-reset', event });
    },
    [setValue, resetValue],
  );

  // The key handler only moves focus; a press changes the value through the context.
  const dispatch = (event: ToggleGroupEvent): void => {
    const result = transitionToggleGroup(machineState, event);
    if (result.focus !== undefined) getRegistration((entry) => entry.value === result.focus)?.element?.focus();
  };

  useControlReport(field, elementRef, primary, parts.control);
  const context = useMemo<ToggleGroupContextValue>(
    () => ({
      facts: (item) => getToggleGroupProps(machineState, ignore, fieldContext).toggle(item),
      press: (pressed, event) => {
        const result = transitionToggleGroup(machineState, { type: 'TOGGLE.PRESS', value: pressed, event });
        if ('value' in result && result.value !== undefined) setValue(result.value, { reason: 'user', event });
      },
      reset,
      submit,
      register,
      refresh,
    }),
    [machineState, fieldContext, setValue, reset, submit, register, refresh],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const focused = getRegistration((entry) => entry.element === event.target);
    getToggleGroupProps(machineState, dispatch, fieldContext).root.onKeyDown(event.nativeEvent, focused?.value);
  };

  // A hidden input blocked the submit: the invalid state shows and the focus goes to the tab stop.
  const onInvalid = (): void => {
    setSubmittedState(true);
    getRegistration((entry) => parts.toggle(entry).tabIndex === 0)?.element?.focus();
  };

  const elementProp = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementProp, elementRef);
  const ours = {
    ...themeAttrs,
    ...withoutReserved(toReactProps(parts.root), ['onKeyDown']),
    ref: mergedRef,
    ...heardBlurProps,
    children: (
      <>
        {children}
        <FormHiddenInputs input={parts.formInput} multiple form={form} onInvalid={onInvalid} />
      </>
    ),
  };
  const props = mergeProps(ours, {
    ...rest,
    onKeyDown: composeEventHandlers(rest.onKeyDown, onKeyDown),
    onBlur: composeEventHandlers(rest.onBlur, (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setTouchedState(true);
    }),
  }) as unknown as ToggleGroupRenderProps;
  const state: ToggleGroupState = {
    value: current,
    multiple: isMultiple,
    disabled: parts.control.disabled === true,
    required: parts.control.required === true,
    orientation: orientation ?? 'horizontal',
  };
  return (
    <FormFieldContext.Provider value={null}>
      <ToggleGroupContext.Provider value={context}>
        {renderElement<ToggleGroupRenderProps, ToggleGroupState>(render, 'div', props, state)}
      </ToggleGroupContext.Provider>
    </FormFieldContext.Provider>
  );
}

/** The {@link ToggleGroup} component and its `displayName`. */
interface ToggleGroupComponent {
  <T extends string = string, M extends boolean = false>(props: ToggleGroupProps<T, M>): ReactElement;
  displayName: string;
}

/**
 * A set of Toggles with one value. It renders a `<div role="radiogroup">` around the `Toggle` elements, or a
 * `<div role="group">` with `multiple`. Every Toggle needs a `value`.
 *
 * Without `multiple`, the value is the `value` of the pressed Toggle, or `null` while none is pressed. With
 * `multiple`, it is a list, in the order the Toggles were pressed. A press on the pressed Toggle releases it, unless
 * `disallowEmpty` keeps the last one pressed. A single group with `disallowEmpty` is a segmented control.
 *
 * Name the group. Inside a `FormField`, the `Label` of the field names it through `aria-labelledby`, and the `Hint`
 * and `FieldError` describe it. Alone, give it `aria-labelledby` or `aria-label`; development warns while nothing
 * names it.
 *
 * The group is one tab stop: the first pressed Toggle, or else the first enabled one. The arrow keys of the
 * `orientation`, Home and End move the focus and never change the value; Space and Enter press. The arrows wrap
 * with `loop`.
 *
 * Control the value with `value` and `onValueChange`, or set `defaultValue` and let the group keep it. The Toggles
 * report no change of their own.
 *
 * With a `name`, the group renders one hidden input for each pressed value, so `FormData`, `required`, `form` and a
 * form reset work. A form reset restores the value that the group had at mount.
 *
 * A `required` group with no value shows `data-invalid` (and `aria-invalid` on a single group) only after the user
 * has left it or tried to submit.
 *
 * @example
 * <ToggleGroup aria-label="Alignment" defaultValue="left" disallowEmpty>
 *   <Toggle value="left">Left</Toggle>
 *   <Toggle value="right">Right</Toggle>
 * </ToggleGroup>
 * @cckPart root
 * @param props - The ToggleGroup props.
 * @returns The rendered element inside the providers.
 */
export const ToggleGroup: ToggleGroupComponent = Object.assign(ToggleGroupImpl, { displayName: 'ToggleGroup' });
