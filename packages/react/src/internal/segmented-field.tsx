'use client';

import {
  createElement,
  useCallback,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
} from 'react';
import { coerceDate } from '@cocokits/cdk/date';
import { connectSegmentInput, createFocusVisit } from '@cocokits/cdk/focus';
import {
  completesSegment,
  createSegmentedFieldState,
  getFieldSegments,
  getSegmentProps,
  getSegmentedFieldKey,
  getSegmentedFieldProps,
  segmentedFieldReducer,
  type EditableUnit,
  type FieldSegment,
  type SegmentedFieldContext,
  type SegmentedFieldEdge,
  type SegmentedFieldEvent,
  type SegmentedFieldKey,
  type SegmentedFieldState,
} from '@cocokits/machines/date-field';
import { formFieldStateAttrs, type FormFieldIds } from '@cocokits/machines/form-field';
import { useFormParticipation } from '@cocokits/react-core';
import type { ReasonChangeEvent } from '@cocokits/shared';
import { useFormFieldContext } from './form-field-context';
import { FormHiddenInputs } from './form-hidden-inputs';
import { mergeProps, withoutReserved } from './merge-props';
import { useControlHandle } from './use-control-handle';
import { useControllableState } from './use-controllable-state';
import { firstSegment, useControlClaim, useControlReport } from './use-field-control';
import { hasFocusWithin, heardBlurProps, useFocusedFact } from './use-focused-fact';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect';
import { useMergedRef } from './use-merged-ref';
import { useSegmentBlurRule, useLostFocus, useSegmentVisits, useUntoldLeave } from './use-segment-focus';
import { useSegmentPress } from './use-segment-press';
import { FIELD_NAME_FIX, useUnnamedWarning } from './use-unnamed-warning';

/** The attributes the machine owns on the root; a consumer value can never replace them. */
export const SEGMENTED_FIELD_RESERVED: readonly string[] = [...formFieldStateAttrs, 'role'];

/** The attributes the machine owns on a segment. */
const SEGMENT_RESERVED = [
  'id',
  'role',
  'tabIndex',
  'contentEditable',
  'inputMode',
  'spellCheck',
  'autoCorrect',
  'data-type',
  'data-placeholder',
  'aria-label',
  'aria-labelledby',
  'aria-valuenow',
  'aria-valuemin',
  'aria-valuemax',
  'aria-valuetext',
  'aria-invalid',
  'aria-required',
  'aria-readonly',
  'aria-disabled',
  'aria-describedby',
];

/** The machine names that React spells differently. */
const REACT_NAMES: Readonly<Record<string, string>> = {
  class: 'className',
  tabindex: 'tabIndex',
  contenteditable: 'contentEditable',
  inputmode: 'inputMode',
  spellcheck: 'spellCheck',
  autocorrect: 'autoCorrect',
};

/** What a block gives {@link useSegmentedField}: the engine context without what the hook tracks, and the hooks. */
export interface SegmentedFieldArgs<R extends string = never> extends Omit<
  SegmentedFieldContext,
  'value' | 'generatedId' | 'field' | 'focused'
> {
  /** The ids of the form field, for a field inside a picker: it claims nothing, but these ids name its segments. */
  readonly groupIds?: FormFieldIds | undefined;
  /** Whether to warn in development when the root has no name; `false` in a picker, which checks its own root. */
  readonly checkName?: boolean | undefined;
  /** The name of the block, for development messages, such as `DateField`. */
  readonly componentName: string;
  /** The controlled value (a `Date`, an ISO text or `null`); `undefined` leaves the field uncontrolled. */
  readonly value?: Date | string | null | undefined;
  /** The start value of an uncontrolled field; a form reset restores it. */
  readonly defaultValue?: Date | string | null | undefined;
  /** Called with the new value after a user edit, a form reset that changes the value and a `setValue` call. */
  readonly onValueChange?:
    ((value: Date | null, details: ReasonChangeEvent<'user' | 'form-reset' | R>) => void) | undefined;
  /** The id of the form that owns the hidden input. */
  readonly form?: string | undefined;
  /**
   * Whether a value shows what the segments already show, so the segments keep their typing buffer. When not set,
   * the same time is the same value. A block that reports a changed value, such as the first day of a month, widens it.
   */
  readonly isSameValue?: ((shown: Date | null, value: Date | null) => boolean) | undefined;
  /** Called for each `edge` effect of the engine: focus stayed because no segment lies further on. */
  readonly onEdge?: ((edge: SegmentedFieldEdge) => void) | undefined;
  /**
   * Called for each `keydown` on a segment that nobody prevented, before the engine reads it. Return `true` to take
   * the key: the engine then gets no event and the default is not prevented.
   */
  readonly onKeyDown?: ((event: KeyboardEvent<HTMLElement>, segment: FieldSegment) => boolean) | undefined;
  /** Called when focus enters the field, or one of the registered elements, from outside all of them. */
  readonly onFocus?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  /** Called when focus leaves the field and every registered element. */
  readonly onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
}

/** What {@link useSegmentedField} returns. */
export interface SegmentedFieldHandle<R extends string = never> {
  /** The segments in reading order. */
  readonly segments: readonly FieldSegment[];
  /** The merged callback ref of the root element, with `focus()` and `reset()` on it; merge the author's refs with it. */
  readonly attachRoot: (node: HTMLElement | null) => void;
  /** The props of the root, in React names, without `ref`: class, role, ARIA, `data-*` and the focus handlers. */
  readonly rootProps: Readonly<Record<string, unknown>>;
  /** The hidden form input; it follows the last segment. */
  readonly hiddenInput: ReactElement;
  /** The props of one segment, in React names. Give them to {@link SegmentElement}. */
  readonly getSegmentProps: (segment: FieldSegment) => Readonly<Record<string, unknown>>;
  /** Sends the text input of an editable segment to the engine. Returns the function that stops it. */
  readonly connectInput: (element: HTMLElement, getSegment: () => FieldSegment) => () => void;
  /** Sets the value with a reason of the block: the segments show it and one change is emitted. */
  readonly setValue: (value: Date | null, reason: R) => void;
  /**
   * Counts an element as part of the field: focus moving between it and the field reports no blur, and focus
   * entering it from outside is focus in the field. Returns the function that stops counting it.
   */
  readonly registerInside: (element: Element) => () => void;
  /** The engine state the segments show: a block that builds on it (a picker) reads the value and the parts from it. */
  readonly state: SegmentedFieldState;
  /** The engine context of the last render: the facts, the value, the ids and the field context. */
  readonly context: SegmentedFieldContext;
  /** The element a list lines up with: the Form field's input wrapper while this control is its primary one. */
  readonly anchor: HTMLElement | null;
}

/**
 * Keeps the values of the last commit for handlers that run later. The setter lets a handler write a newer value
 * before the next commit.
 */
function useLatest<T>(value: T): readonly [() => T, (next: T) => void] {
  const ref = useRef(value);
  useIsomorphicLayoutEffect(() => {
    ref.current = value;
  });
  const get = useCallback(() => ref.current, []);
  const set = useCallback((next: T) => {
    ref.current = next;
  }, []);
  return [get, set];
}

/** The element a list lines up with: the Form field's input wrapper while this control is its primary one. */
const anchorOf = (field: ReturnType<typeof useFormFieldContext>, primary: boolean): HTMLElement | null =>
  primary ? (field?.inputWrapper ?? null) : null;

/**
 * A blocked submit: the browser found the hidden input invalid. The field then counts as invalid and submitted, until
 * the time of its value changes. An equal date in another object is no change.
 */
function useBlockedSubmit(time: number | undefined): readonly [boolean, (blocked: boolean) => void] {
  const [blocked, setBlocked] = useState(false);
  const [seenTime, setSeenTime] = useState(time);
  if (seenTime !== time) {
    setSeenTime(time);
    setBlocked(false);
  }
  return [blocked, setBlocked];
}

/** The engine keeps the focused segment until the blur. A disabled field shows no focus, also when the blur comes later. */
const withFocus = (state: SegmentedFieldState, focused: boolean): SegmentedFieldState =>
  focused ? state : { ...state, focused: null };

const sameTime = (a: Date | null, b: Date | null): boolean => a?.getTime() === b?.getTime();

/**
 * Runs the engine of a segmented field in React: the value, the form participation, the focus and the touched
 * facts. A block gives its anatomy and units and renders the root, the segments and the hidden input from the handle.
 * Internal: exported for the blocks that are separate entry points; not for direct use outside CocoKits.
 *
 * @typeParam R - The reasons a block adds to `'user'` and `'form-reset'` for its own `setValue` calls.
 * @param args - The engine context, the value props and the optional hooks.
 * @returns The handle for the block.
 */
export function useSegmentedField<R extends string = never>(args: SegmentedFieldArgs<R>): SegmentedFieldHandle<R> {
  const {
    componentName,
    value: valueProp,
    defaultValue,
    onValueChange,
    form,
    isSameValue = sameTime,
    onEdge,
    onKeyDown,
    onFocus,
    onBlur,
    groupIds,
    checkName,
    ...engine
  } = args;
  const hooks = { onEdge, onKeyDown, onFocus, onBlur };
  const field = useFormFieldContext();
  const generatedId = useId();
  const rootElement = useRef<HTMLElement | null>(null);
  const hiddenInput = useRef<HTMLInputElement | null>(null);
  const controlledValue = valueProp === undefined ? undefined : coerceDate(valueProp);
  const [mountValue] = useState<Date | null>(() => controlledValue ?? coerceDate(defaultValue ?? null));
  const [value, setValue] = useControllableState<Date | null, ReasonChangeEvent<'user' | 'form-reset' | R>>({
    value: controlledValue,
    defaultValue: mountValue,
    onChange: onValueChange,
    name: `${componentName} value`,
  });
  const [touchedState, setTouchedState] = useState(false);
  const [dirtyState, setDirtyState] = useState(false);
  const [blocked, setBlocked] = useBlockedSubmit(value?.getTime());
  const primary = useControlClaim(
    field,
    rootElement,
    'This field gets no generated id and no description from the field, and its state does not reach the field.',
    firstSegment,
  );

  const participation = useFormParticipation({
    elementRef: hiddenInput,
    getValue: () => getLatest().text,
    onReset: (event) => {
      setTouchedState(false);
      setDirtyState(false);
      setBlocked(false);
      dispatch({ type: 'FORM.RESET', value: mountValue }, event);
    },
  });

  const disabled = engine.disabled === true || participation.fieldsetDisabled;
  const visit = useRef(createFocusVisit());
  const [focused, setFocused] = useFocusedFact(
    field,
    disabled,
    rootElement,
    useSegmentBlurRule(visit, rootElement, hasFocusWithin),
  );

  const context: SegmentedFieldContext = {
    ...engine,
    disabled,
    invalid: engine.invalid === true || blocked,
    touched: engine.touched ?? touchedState,
    dirty: engine.dirty ?? dirtyState,
    submitted: (engine.submitted ?? participation.submitted) || blocked,
    focused,
    value,
    generatedId,
    field: field ? { ids: primary ? field.ids : groupIds, state: field.own, hasLabel: field.hasLabel } : undefined,
  };
  // What a change of the layout depends on: the locale, the units and the hour cycle.
  const layout = `${context.locale}|${context.units.join()}|${String(context.hourCycle)}`;
  const [held, setHeld] = useState(() => ({ layout, state: createSegmentedFieldState(context) }));
  let { state } = held;
  // A value written from outside, a value the parent kept, or a new layout: the segments show the value again.
  if (held.layout !== layout || !isSameValue(state.value, value)) {
    state = segmentedFieldReducer<R>(state, { type: 'VALUE.SYNC', value }, context).state;
    setHeld({ layout, state });
  }

  const parts = getSegmentedFieldProps(withFocus(state, focused), context);
  const segments = getFieldSegments(state, context);
  // Read by the handlers, which run after the commit that made them.
  const [getLatest, setLatest] = useLatest({ state, context, layout, hooks, text: parts.formInput.values[0] ?? '' });
  useControlReport(field, rootElement, primary, parts.control);
  useUnnamedWarning(componentName, rootElement, {
    fix: FIELD_NAME_FIX,
    enabled: checkName,
    key: [engine.ariaLabel, engine.ariaLabelledBy].join('|'),
  });

  // The segments are the root's children, or the children of a part inside it (the field part of a picker).
  const segmentElements = (): HTMLElement[] =>
    Array.from(rootElement.current?.querySelectorAll<HTMLElement>('[data-type]') ?? []);
  const focusUnit = (unit: EditableUnit): void => {
    segmentElements()
      .find((element) => element.dataset.type === unit)
      ?.focus();
  };
  const focusFirst = (options?: FocusOptions): void => {
    firstSegment(rootElement.current)?.focus(options);
  };

  function dispatch(event: SegmentedFieldEvent<R>, source: Event | null): void {
    const current = getLatest();
    const result = segmentedFieldReducer<R>(current.state, event, current.context);
    setLatest({ ...current, state: result.state });
    setHeld({ layout: current.layout, state: result.state });
    const { emit, focus, edge } = result.effects;
    if (emit) {
      if (emit.reason !== 'form-reset') setDirtyState(true);
      setValue(emit.value, { reason: emit.reason, event: source });
    }
    if (focus !== undefined) focusUnit(focus);
    if (edge !== undefined) current.hooks.onEdge?.(edge);
  }

  const dispatchKey = (event: Event, segment: FieldSegment, key: SegmentedFieldKey): void => {
    dispatch({ type: 'SEGMENT.KEY', unit: segment.type as EditableUnit, key, today: new Date() }, event);
  };

  const clearFocus = (source: Event | null): void => {
    dispatch({ type: 'FIELD.BLUR', today: new Date() }, source);
    setFocused(false);
  };
  const { isInside, focusIn, focusOut, registerInside } = useSegmentVisits(
    visit,
    rootElement,
    (event) => {
      setFocused(true);
      getLatest().hooks.onFocus?.(event);
    },
    (event) => {
      clearFocus(event.nativeEvent);
      setTouchedState(true);
      getLatest().hooks.onBlur?.(event);
    },
  );
  useUntoldLeave(visit, rootElement, isInside, disabled, field);
  useLostFocus(rootElement, { focused, layout }, isInside, () => {
    clearFocus(null);
  });
  const press = useSegmentPress(
    rootElement,
    segmentElements,
    (node) => isInside(node) || field?.inputWrapper?.contains(node) === true,
  );

  const handleRef = useControlHandle({
    focus: focusFirst,
    reset: () => {
      setTouchedState(false);
      setDirtyState(false);
      setBlocked(false);
      participation.clearSubmitted();
      const current = getLatest();
      const next = segmentedFieldReducer<R>(
        current.state,
        { type: 'VALUE.SYNC', value: current.context.value },
        current.context,
      ).state;
      setLatest({ ...current, state: next });
      setHeld({ layout: current.layout, state: next });
    },
  });
  const attachRoot = useMergedRef<HTMLElement>(rootElement, handleRef, undefined);

  // The callback stays stable and reads the latest handlers: a new connection would drop a running composition.
  const inputApi = useRef({ dispatch, dispatchKey, context });
  useIsomorphicLayoutEffect(() => {
    inputApi.current = { dispatch, dispatchKey, context };
  });
  const connectInput = useCallback(
    (element: HTMLElement, getSegment: () => FieldSegment) =>
      connectSegmentInput(element, {
        text: () => getSegment().text,
        type: (text, event) => {
          const unit = getSegment().type as EditableUnit;
          inputApi.current.dispatch({ type: 'SEGMENT.TYPE', unit, text, today: new Date() }, event);
        },
        isComplete: (text) => completesSegment(getSegment(), text, inputApi.current.context),
        remove: (key, event) => {
          inputApi.current.dispatchKey(event, getSegment(), key);
        },
      }),
    [],
  );

  const onSegmentKeyDown = (event: KeyboardEvent<HTMLElement>, segment: FieldSegment): void => {
    // A key of an input method belongs to its text, also in a picker. Safari marks the last one by its key code only.
    if (event.nativeEvent.isComposing || Reflect.get(event, 'keyCode') === 229) return;
    if (event.defaultPrevented || onKeyDown?.(event, segment) === true) return;
    if (event.key === 'Enter') event.preventDefault();
    const key = getSegmentedFieldKey(event.nativeEvent);
    if (key === null) return;
    event.preventDefault();
    dispatchKey(event.nativeEvent, segment, key);
  };

  const onInvalid = (): void => {
    setBlocked(true);
    // The browser focuses the invalid input right after the event, so the first segment takes the focus after it.
    focusFirst();
    setTimeout(focusFirst, 0);
  };

  return {
    segments,
    attachRoot,
    rootProps: {
      ...Object.fromEntries(Object.entries(parts.root).map(([name, entry]) => [REACT_NAMES[name] ?? name, entry])),
      ...heardBlurProps,
      onFocus: focusIn,
      onBlur: focusOut,
      ...press,
    },
    hiddenInput: (
      <FormHiddenInputs
        input={parts.formInput}
        multiple={false}
        form={form}
        always
        inputRef={hiddenInput}
        onInvalid={onInvalid}
      />
    ),
    getSegmentProps: (segment) => ({
      ...Object.fromEntries(
        Object.entries(getSegmentProps(segment, state, context)).map(([name, entry]) => [
          REACT_NAMES[name] ?? name,
          entry,
        ]),
      ),
      suppressContentEditableWarning: true,
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        onSegmentKeyDown(event, segment);
      },
      onFocus: () => {
        if (segment.isEditable) dispatch({ type: 'SEGMENT.FOCUS', unit: segment.type as EditableUnit }, null);
      },
    }),
    connectInput,
    setValue: (next, reason) => {
      dispatch({ type: 'VALUE.SET', value: next, reason }, null);
    },
    registerInside,
    state,
    context,
    anchor: anchorOf(field, primary),
  };
}

/** Props of {@link SegmentElement}. */
export interface SegmentElementProps<R extends string = never> {
  /** The handle of the field the segment belongs to. */
  readonly handle: SegmentedFieldHandle<R>;
  /** The segment to show. */
  readonly segment: FieldSegment;
  /** The theme `data-*` attributes of the segment part. */
  readonly themeAttrs?: Readonly<Record<string, string | undefined>> | undefined;
  /** The author's ref. */
  readonly ref?: Ref<HTMLElement> | undefined;
  /** The author's other props, which pass through. */
  readonly [prop: string]: unknown;
}

/**
 * One segment of a segmented field: a `<span>` with the id, class, role, ARIA and `data-*` of the engine, and the
 * keys, the text input and the focus of the field. Internal: exported for the blocks that are separate entry
 * points; not for direct use outside CocoKits.
 *
 * @param props - The handle, the segment and the author's props.
 * @returns The rendered segment.
 */
export function SegmentElement<R extends string = never>({
  handle,
  segment,
  themeAttrs,
  ref,
  ...rest
}: SegmentElementProps<R>): ReactElement {
  const node = useRef<HTMLElement | null>(null);
  const merged = useMergedRef<HTMLElement>(ref, undefined, node);
  const { connectInput } = handle;
  const { type, isEditable } = segment;
  const [getSegment] = useLatest(segment);
  // Native listeners: React builds its `onBeforeInput` from other events, and it cannot cancel the edit.
  useIsomorphicLayoutEffect(() => {
    const element = node.current;
    return element !== null && isEditable ? connectInput(element, getSegment) : undefined;
  }, [connectInput, getSegment, type, isEditable]);

  const props = mergeProps(
    { ...themeAttrs, ...handle.getSegmentProps(segment), ref: merged, children: segment.text },
    withoutReserved(rest, SEGMENT_RESERVED),
  );
  return createElement('span', props);
}
