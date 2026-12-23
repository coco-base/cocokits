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
import { deepActiveElement, whenFocusLeaves } from '@cocokits/cdk/focus';
import {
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
} from '@cocokits/machines/date-field';
import { formFieldStateAttrs } from '@cocokits/machines/form-field';
import { useFormParticipation } from '@cocokits/vue-core';
import { useFormFieldContext } from './form-field-context';
import { formHiddenInputs } from './form-hidden-inputs';
import { omit } from './record';
import { rootElementOf } from './root-element';
import type { SegmentedFieldArgs, SegmentedFieldHandle } from './segmented-field.types';
import { useFieldControl } from './use-field-control';
import { useUnnamedWarning } from './use-unnamed-warning';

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

/** What a press gives focus to by itself. */
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';

/**
 * Takes the focus off a segment on a press outside the field on nothing focusable. A browser puts the caret of such a
 * press into the nearest editable text, which focuses a segment again, so the default action is prevented.
 * A press that the page prevented is left alone.
 */
function leaveOnEmptyPress(
  event: MouseEvent,
  segments: readonly HTMLElement[],
  belongs: (node: Node) => boolean,
): void {
  const [target] = event.composedPath();
  if (event.defaultPrevented || !(target instanceof Element) || belongs(target) || target.closest(FOCUSABLE)) return;
  const active = deepActiveElement(target.ownerDocument);
  if (!(active instanceof HTMLElement) || !segments.includes(active)) return;
  event.preventDefault();
  active.blur();
}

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
  // `reset()` clears the submitted fact until the form is submitted again.
  const submittedCleared = ref(false);
  // A blocked submit: the browser found the hidden input invalid. The field then counts as invalid and submitted.
  const blocked = ref(false);
  // A new key makes the hidden input again, so the browser's reset (which clears it) cannot leave it empty.
  const inputsKey = ref(0);

  const primary = useFieldControl(
    field,
    rootElement,
    () => parts.value.control,
    'gets no generated id and no description from the field, and its state does not reach the field',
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

  const context = computed<SegmentedFieldContext>(() => {
    const own = args.context();
    return {
      ...own,
      disabled: own.disabled === true || participation.fieldsetDisabled.value,
      invalid: own.invalid === true || blocked.value,
      touched: own.touched ?? touchedState.value,
      dirty: own.dirty ?? dirtyState.value,
      submitted: (own.submitted ?? (participation.submitted.value && !submittedCleared.value)) || blocked.value,
      focused: focused.value,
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

  const parts = computed(() => getSegmentedFieldProps(state.value, context.value));
  const segments = computed(() => getFieldSegments(state.value, context.value));
  useUnnamedWarning(args.componentName, rootElement, { fix: NAME_FIX });

  // The segments are the root's children, or the children of a part inside it (the field part of a picker).
  const segmentElements = (): HTMLElement[] =>
    Array.from(rootElement.value?.querySelectorAll<HTMLElement>('[data-type]') ?? []);
  const focusUnit = (unit: EditableUnit): void => {
    segmentElements()
      .find((element) => element.dataset.type === unit)
      ?.focus();
  };
  const focus = (options?: FocusOptions): void => {
    segmentElements()
      .find((element) => element.getAttribute('role') === 'spinbutton')
      ?.focus(options);
  };

  function dispatch(event: SegmentedFieldEvent<R>): void {
    const result = segmentedFieldReducer<R>(state.value, event, context.value);
    state.value = result.state;
    const { emit, focus: focusTarget, edge } = result.effects;
    if (emit) {
      if (emit.reason !== 'form-reset') {
        dirtyState.value = true;
        blocked.value = false;
      }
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

  const focusIn = (event: FocusEvent): void => {
    if (isInside(event.relatedTarget)) return;
    focused.value = true;
    args.onFocus?.(event);
  };
  const focusOut = (event: FocusEvent): void => {
    // A `focus()` call gives no related target: the check waits to see where focus ends.
    whenFocusLeaves(event, isInside, () => {
      dispatch({ type: 'FIELD.BLUR', today: new Date() });
      focused.value = false;
      touchedState.value = true;
      args.onBlur?.(event);
    });
  };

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

  // The field's own `focus()` lets a press on the box of a FormField reach the first segment.
  onMounted(() => {
    if (rootElement.value) Object.assign(rootElement.value, { focus });
  });

  const reset = (): void => {
    touchedState.value = false;
    dirtyState.value = false;
    blocked.value = false;
    submittedCleared.value = true;
    state.value = segmentedFieldReducer<R>(
      state.value,
      { type: 'VALUE.SYNC', value: modelDate.value },
      context.value,
    ).state;
  };
  watch(participation.submitted, (submitted) => {
    if (submitted) submittedCleared.value = false;
  });

  const onBeforeInput = (event: InputEvent, segment: FieldSegment): void => {
    if (event.isComposing) return;
    event.preventDefault();
    const { inputType, data } = event;
    if (inputType === 'deleteContentBackward') dispatchKey(segment, 'Backspace');
    else if (inputType === 'deleteContentForward') dispatchKey(segment, 'Delete');
    else if (inputType === 'insertText' && data) {
      dispatch({ type: 'SEGMENT.TYPE', unit: segment.type as EditableUnit, text: data, today: new Date() });
    }
  };

  const onSegmentKeyDown = (event: KeyboardEvent, segment: FieldSegment): void => {
    if (event.defaultPrevented || args.onKeyDown?.(event, segment) === true) return;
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
        { onFocusin: focusIn, onFocusout: focusOut },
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
            onBeforeinput: (event: InputEvent) => {
              onBeforeInput(event, segment);
            },
            onKeydown: (event: KeyboardEvent) => {
              onSegmentKeyDown(event, segment);
            },
            onFocus: () => {
              dispatch({ type: 'SEGMENT.FOCUS', unit: segment.type as EditableUnit });
            },
          }
        : {}),
    }),
    setValue: (value, reason) => {
      dispatch({ type: 'VALUE.SET', value, reason });
    },
    registerInside,
    state,
    context,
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
 * the engine, and the keys, the `beforeinput` and the focus of the field. Its default slot is the text of the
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
    return () => {
      const bound = mergeProps(
        omit(attrs, ...SEGMENT_RESERVED),
        props.themeAttrs ?? {},
        props.handle.getSegmentProps(props.segment),
      );
      return h('span', bound, slots.default ? slots.default() : props.segment.text);
    };
  },
});
