import {
  computed,
  defineComponent,
  h,
  inject,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  useId,
  watch,
  type Component,
  type ComponentPublicInstance,
  type InjectionKey,
  type PropType,
} from 'vue';
import { coerceDate } from '@cocokits/cdk/date';
import {
  connectSegmentInput,
  createFocusVisit,
  deepActiveElement,
  focusOnPress,
  leaveOnEmptyPress,
} from '@cocokits/cdk/focus';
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
  type SegmentedFieldEvent,
  type SegmentedFieldKey,
  type SegmentedFieldKeyEvent,
} from '@cocokits/machines/date-field';
import { formFieldStateAttrs, resolveFormFieldState } from '@cocokits/machines/form-field';
import { useFormParticipation } from '@cocokits/vue-core';
import { useFormFieldContext } from './form-field-context';
import { formHiddenInputs } from './form-hidden-inputs';
import { omit } from './record';
import { rootElementOf } from './root-element';
import type { SegmentedFieldArgs, SegmentedFieldHandle } from './segmented-field.types';
import { firstSegment, useFieldControl } from './use-field-control';
import { useUnnamedWarning } from './use-unnamed-warning';
import { watchTouchedReset } from './watch-touched-reset';

const NAME_FIX =
  'Put the field in a FormField with a Label, or add an aria-label, or an aria-labelledby that points to an element with text.';

/** The attributes the machine owns on the root; an author's value can never replace them. */
const ROOT_RESERVED: readonly string[] = [...formFieldStateAttrs, 'role'];

/** The attributes the machine owns on a segment. */
const SEGMENT_RESERVED: readonly string[] = [
  'id',
  'role',
  'tabindex',
  'contenteditable',
  'inputmode',
  'spellcheck',
  'autocorrect',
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

/** Whether a key belongs to an input method. WebKit sends one after the end of a composition, with the code only. */
const isComposingKey = (event: SegmentedFieldKeyEvent): boolean => event.isComposing === true || event.keyCode === 229;

const sameTime = (a: Date | null, b: Date | null): boolean => a?.getTime() === b?.getTime();

/**
 * Runs the engine of a segmented field in Vue: the value, the form participation, the focus and the touched facts.
 * A block gives its anatomy and units and renders the root, the segments and the hidden input from the handle.
 * Internal: exported for the blocks that are separate entry points; not for direct use outside CocoKits.
 *
 * @internal
 * @typeParam R - The reasons a block adds to `'user'` and `'form-reset'` for its own `setValue` calls.
 * @param args - The engine context, the model and the optional hooks.
 * @returns The handle for the block.
 */
export function useSegmentedField<R extends string = never>(args: SegmentedFieldArgs<R>): SegmentedFieldHandle<R> {
  const field = useFormFieldContext();
  const generatedId = useId();
  const root = shallowRef<Element | ComponentPublicInstance | null>(null);
  const rootElement = computed(
    () => (root.value instanceof Element ? root.value : rootElementOf(root.value)) as HTMLElement | null,
  );
  const hiddenInput = shallowRef<HTMLInputElement | null>(null);
  const inside = new Set<Element>();
  const modelDate = computed(() => coerceDate(args.model.value ?? null));
  const mountValue = modelDate.value;
  const focused = ref(false);
  const touchedState = ref(false);
  const dirtyState = ref(false);
  // A blocked submit: the browser found the hidden input invalid. The field then counts as invalid and submitted.
  const blocked = ref(false);
  // Another time of the value, from the user or the parent, takes the blocked look away. An equal `Date` keeps it.
  watch(
    () => modelDate.value?.getTime(),
    () => {
      blocked.value = false;
    },
    { flush: 'sync' },
  );
  // A new key makes the hidden input again, so the browser's reset (which clears it) cannot leave it empty.
  const inputsKey = ref(0);

  const primary = useFieldControl(
    field,
    rootElement,
    () => parts.value.control,
    'gets no generated id and no description from the field, and its state does not reach the field',
    firstSegment,
  );
  const participation = useFormParticipation({
    elementRef: hiddenInput,
    getValue: () => parts.value.facts.hiddenInputText,
    onReset: () => {
      touchedState.value = false;
      dirtyState.value = false;
      blocked.value = false;
      inputsKey.value += 1;
      dispatch({ type: 'FORM.RESET', value: mountValue });
    },
  });

  const selfDisabled = computed(() => args.context().disabled === true || participation.fieldsetDisabled.value);
  const isDisabled = computed(() => resolveFormFieldState(field?.own.value, { disabled: selfDisabled.value }).disabled);
  const context = computed<SegmentedFieldContext>(() => {
    const own = args.context();
    return {
      ...own,
      disabled: selfDisabled.value,
      invalid: own.invalid === true || blocked.value,
      touched: own.touched ?? touchedState.value,
      dirty: own.dirty ?? dirtyState.value,
      submitted: (own.submitted ?? participation.submitted.value) || blocked.value,
      // A disabled field shows no focus. The visit goes on until the browser takes the focus away.
      focused: focused.value && !isDisabled.value,
      value: modelDate.value,
      generatedId,
      field: field
        ? {
            ids: primary.value ? field.ids.value : args.groupIds?.(),
            state: field.own.value,
            hasLabel: field.hasLabel.value,
          }
        : undefined,
    };
  });
  // What a change of the layout depends on: the locale, the units and the hour cycle.
  const layout = computed(
    () => `${context.value.locale}|${context.value.units.join()}|${String(context.value.hourCycle)}`,
  );
  const state = shallowRef(createSegmentedFieldState(context.value));
  let shownLayout = layout.value;
  // A value written from outside, a value the parent kept, or a new layout: the segments show the value again.
  watch([layout, () => state.value.value?.getTime(), () => modelDate.value?.getTime()], () => {
    if (shownLayout === layout.value && (args.isSameValue ?? sameTime)(state.value.value, modelDate.value)) return;
    shownLayout = layout.value;
    state.value = segmentedFieldReducer<R>(
      state.value,
      { type: 'VALUE.SYNC', value: modelDate.value },
      context.value,
    ).state;
  });

  // The engine also counts a focused segment as focus of the field.
  const shownState = computed(() =>
    context.value.focused === true || state.value.focused === null ? state.value : { ...state.value, focused: null },
  );
  const parts = computed(() => getSegmentedFieldProps(shownState.value, context.value));
  const segments = computed(() => getFieldSegments(state.value, context.value));
  // A picker checks the name of its own root.
  if (args.groupIds === undefined) useUnnamedWarning(args.componentName, rootElement, { fix: NAME_FIX });

  // The segments are the root's children, or the children of a part inside it (the field part of a picker).
  const segmentElements = (): HTMLElement[] =>
    Array.from(rootElement.value?.querySelectorAll<HTMLElement>('[data-type]') ?? []);
  const focusUnit = (unit: EditableUnit): void => {
    segmentElements()
      .find((element) => element.dataset.type === unit)
      ?.focus();
  };
  const focus = (options?: FocusOptions): void => {
    firstSegment(rootElement.value)?.focus(options);
  };

  function dispatch(event: SegmentedFieldEvent<R>): void {
    const result = segmentedFieldReducer<R>(state.value, event, context.value);
    state.value = result.state;
    const { emit, focus: focusTarget, edge } = result.effects;
    if (emit) {
      if (emit.reason !== 'form-reset') dirtyState.value = true;
      args.model.value = emit.value;
      args.onChange?.(emit.value, emit.reason);
    }
    if (focusTarget !== undefined) focusUnit(focusTarget);
    if (edge !== undefined) args.onEdge?.(edge);
  }

  const dispatchKey = (segment: FieldSegment, key: SegmentedFieldKey): void => {
    dispatch({ type: 'SEGMENT.KEY', unit: segment.type as EditableUnit, key, today: new Date() });
  };

  const isInside = (node: EventTarget | null): boolean =>
    node instanceof Node &&
    (rootElement.value?.contains(node) === true || Array.from(inside).some((element) => element.contains(node)));

  const visit = createFocusVisit();
  const focusIn = (event: FocusEvent): void => {
    visit.enter(event, isInside, () => {
      focused.value = true;
      args.onFocus?.(event);
    });
  };
  const focusOut = (event: FocusEvent): void => {
    visit.leave(event, isInside, () => {
      dispatch({ type: 'FIELD.BLUR', today: new Date() });
      focused.value = false;
      touchedState.value = true;
      args.onBlur?.(event);
    });
  };

  // When the window has lost the focus, the browser takes the focus from a disabled segment and sends nothing. The missing
  // `focusout` comes from the root, once the field is enabled again.
  watch(
    isDisabled,
    (next, _previous, onCleanup) => {
      if (next) return;
      // An event that was heard in this task is worked off first.
      const timer = setTimeout(() => {
        if (rootElement.value) visit.settle(rootElement.value, isInside);
      });
      onCleanup(() => {
        clearTimeout(timer);
      });
    },
    { flush: 'post' },
  );

  // A new layout can remove the segment that has the focus, and a browser may send no `focusout` for it. The visit and
  // the touched fact stay as they are.
  watch(
    layout,
    () => {
      if (!focused.value || isInside(deepActiveElement(rootElement.value?.ownerDocument ?? document))) return;
      focused.value = false;
      dispatch({ type: 'FIELD.BLUR', today: new Date() });
    },
    { flush: 'post' },
  );

  const unregister = new Set<() => void>();
  const registerInside = (element: Element): (() => void) => {
    inside.add(element);
    // The registered element is outside the field's DOM, so it reports native events to the same handlers.
    const onIn = (event: Event): void => {
      focusIn(event as FocusEvent);
    };
    const onOut = (event: Event): void => {
      focusOut(event as FocusEvent);
    };
    element.addEventListener('focusin', onIn);
    element.addEventListener('focusout', onOut);
    const stop = (): void => {
      inside.delete(element);
      element.removeEventListener('focusin', onIn);
      element.removeEventListener('focusout', onOut);
      unregister.delete(stop);
    };
    unregister.add(stop);
    return stop;
  };
  onBeforeUnmount(() => {
    for (const stop of [...unregister]) stop();
  });

  const onMousedown = (event: MouseEvent): void => {
    if (rootElement.value) focusOnPress(event, rootElement.value, segmentElements());
  };
  // It listens on the document, after the handlers of the page. The box of a FormField belongs to the field.
  let stopPress: (() => void) | undefined;
  onMounted(() => {
    const owner = rootElement.value?.ownerDocument ?? document;
    const onPress = (event: MouseEvent): void => {
      leaveOnEmptyPress(
        event,
        segmentElements(),
        (node) => isInside(node) || field?.inputWrapper.value?.contains(node) === true,
      );
    };
    owner.addEventListener('mousedown', onPress);
    stopPress = () => {
      owner.removeEventListener('mousedown', onPress);
    };
  });
  onBeforeUnmount(() => stopPress?.());

  // The segments show the value again: a half-typed one is not in it.
  const showValue = (): void => {
    const event = { type: 'VALUE.SYNC', value: modelDate.value } as const;
    state.value = segmentedFieldReducer<R>(state.value, event, context.value).state;
  };
  // The field of a picker is left alone: the user can be in another part, and the picker resets its fields itself.
  watchTouchedReset(
    () => args.context().touched,
    () => focused.value || args.groupIds !== undefined,
    showValue,
  );
  const reset = (): void => {
    touchedState.value = false;
    dirtyState.value = false;
    blocked.value = false;
    participation.clearSubmitted();
    showValue();
  };

  const onSegmentKeyDown = (event: KeyboardEvent, segment: FieldSegment): void => {
    if (isComposingKey(event) || event.defaultPrevented) return;
    if (args.onKeyDown?.(event, segment) === true) return;
    if (event.key === 'Enter') event.preventDefault();
    const key = getSegmentedFieldKey(event);
    if (key === null) return;
    event.preventDefault();
    dispatchKey(segment, key);
  };

  const onInvalid = (): void => {
    blocked.value = true;
    // The browser focuses the invalid input right after the event, so the first segment takes the focus after it.
    focus();
    setTimeout(focus, 0);
  };

  return {
    segments,
    parts,
    setRoot: (instance) => {
      root.value = instance;
    },
    rootBound: (attrs, themeAttrs) =>
      mergeProps(
        omit(attrs, 'class', ...ROOT_RESERVED),
        themeAttrs,
        omit(parts.value.root, 'class'),
        { onFocusin: focusIn, onFocusout: focusOut, onMousedown },
        { class: [parts.value.root.class, attrs.class] },
      ),
    hiddenInputs: () =>
      formHiddenInputs({
        entries: parts.value.formInput.values,
        formInput: parts.value.formInput,
        form: args.form(),
        autocomplete: 'off',
        generation: inputsKey.value,
        onInvalid,
        inputRef: hiddenInput,
      }),
    getSegmentProps: (segment) => ({
      ...getSegmentProps(segment, state.value, context.value),
      ...(segment.isEditable
        ? {
            onKeydown: (event: KeyboardEvent) => {
              onSegmentKeyDown(event, segment);
            },
            onFocus: () => {
              dispatch({ type: 'SEGMENT.FOCUS', unit: segment.type as EditableUnit });
            },
          }
        : {}),
    }),
    onType: (segment, text) => {
      dispatch({ type: 'SEGMENT.TYPE', unit: segment.type as EditableUnit, text, today: new Date() });
    },
    onRemove: dispatchKey,
    setValue: (value, reason) => {
      dispatch({ type: 'VALUE.SET', value, reason });
    },
    registerInside,
    state: shownState,
    context,
    fieldsetDisabled: participation.fieldsetDisabled,
    anchor: computed(() => (primary.value ? (field?.inputWrapper.value ?? null) : null)),
    focus,
    reset,
    element: () => rootElement.value,
  };
}

/** Where a part finds the field it belongs to. @internal */
export const SEGMENTED_FIELD_KEY: InjectionKey<SegmentedFieldHandle<string>> = Symbol('cck-segmented-field');

/**
 * Gives the parts below the field its handle. Call it in `setup` of the root.
 *
 * @internal
 * @param handle - The handle of the field.
 */
export function provideSegmentedField(handle: SegmentedFieldHandle): void {
  provide(SEGMENTED_FIELD_KEY, handle as unknown as SegmentedFieldHandle<string>);
}

/**
 * Reads the handle of the field the part is in.
 *
 * @internal
 * @param partName - The name of the part, for the error text.
 * @returns The handle.
 */
export function useSegmentedFieldContext(partName: string): SegmentedFieldHandle<string> {
  const handle = inject(SEGMENTED_FIELD_KEY, undefined);
  if (!handle) throw new Error(`CocoKits: ${partName} must be used inside its field root.`);
  return handle;
}

/**
 * One segment of a segmented field: a `<span>` with the id, class, role, ARIA and `data-*` of
 * the engine, and the keys, the text input and the focus of the field. Its default slot is the text of the
 * segment. Internal: exported for the blocks that are separate entry points; not for direct use outside CocoKits.
 *
 * @internal
 */
export const SegmentElement: Component = defineComponent({
  name: 'CckSegmentElement',
  inheritAttrs: false,
  props: {
    handle: { type: Object as PropType<SegmentedFieldHandle>, required: true },
    segment: { type: Object as PropType<FieldSegment>, required: true },
    themeAttrs: { type: Object as PropType<Record<string, unknown>>, default: undefined },
  },
  setup(props, { attrs, slots }) {
    const element = shallowRef<HTMLElement | null>(null);
    let disconnect: (() => void) | undefined;
    const connect = (): void => {
      disconnect?.();
      disconnect = undefined;
      if (!element.value || !props.segment.isEditable) return;
      disconnect = connectSegmentInput(element.value, {
        text: () => props.segment.text,
        type: (text) => {
          props.handle.onType(props.segment, text);
        },
        isComplete: (text) => completesSegment(props.segment, text, props.handle.context.value),
        remove: (key) => {
          props.handle.onRemove(props.segment, key);
        },
      });
    };
    onMounted(connect);
    // Keys of the app, such as the place in the list, can give the element another unit.
    watch(() => props.segment.type, connect, { flush: 'post' });
    onBeforeUnmount(() => disconnect?.());
    return () => {
      const bound = mergeProps(
        omit(attrs, ...SEGMENT_RESERVED),
        props.themeAttrs ?? {},
        props.handle.getSegmentProps(props.segment),
        { ref: element },
      );
      return h('span', bound, slots.default ? slots.default() : props.segment.text);
    };
  },
});
