<script setup lang="ts">
import {
  computed,
  mergeProps,
  nextTick,
  provide,
  ref,
  shallowRef,
  useAttrs,
  useId,
  useTemplateRef,
  type ComponentPublicInstance,
} from 'vue';
import {
  getSliderProps,
  isSameSliderValue,
  sliderAnatomy,
  sliderValues,
  transitionSlider,
  type SliderEvent,
  type SliderGesture,
  type SliderProps as MachineProps,
  type SliderThumbIndex,
  type SliderTransition,
  type SliderValue,
} from '@cocokits/machines/slider';
import { Primitive, useFormParticipation, useLocale, useThemeAttrs } from '@cocokits/vue-core';
import { nonEmpty, useFormFieldContext } from '../internal/form-field-context';
import { rootElementOf } from '../internal/root-element';
import { omit } from '../internal/record';
import { useDefaultModel } from '../internal/use-default-model';
import { useFieldControl } from '../internal/use-field-control';
import { useFocusedFact } from '../internal/use-focused-fact';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { SLIDER_KEY, type SliderThumbGetter } from './slider.context';
import { useSliderConfig } from './slider.config';
import type { SliderRootEmits, SliderRootProps } from './slider.types';
import { useIssueLog } from './use-issue-log';

defineOptions({ name: 'CckSliderRoot', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets a given `touched`, `dirty` or `submitted` win.
const props = withDefaults(defineProps<SliderRootProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  min: undefined,
  max: undefined,
  step: undefined,
  largeStep: undefined,
  minStepsBetweenThumbs: undefined,
  orientation: 'horizontal',
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  invalid: undefined,
  pending: undefined,
  hidden: undefined,
  touched: undefined,
  dirty: undefined,
  submitted: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  ariaDescribedby: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  format: undefined,
  locale: undefined,
  labels: undefined,
  as: 'div',
  asChild: false,
});
const emit = defineEmits<SliderRootEmits>();
defineSlots<{
  /**
   * The track, with its range and thumbs, and the value text. When not set, the Slider is empty.
   *
   * @example
   * <SliderRoot v-model="volume" aria-label="Volume">
   *   <SliderTrack>
   *     <SliderRange />
   *     <SliderMarks>
   *       <SliderMark :value="0">0</SliderMark>
   *       <SliderMark :value="100">100</SliderMark>
   *     </SliderMarks>
   *     <SliderThumb />
   *   </SliderTrack>
   *   <SliderValue />
   * </SliderRoot>
   *
   * @cckSemantic slider.default
   */
  default?(): unknown;
}>();

const NAME_FIX =
  'Add an aria-label or aria-labelledby to SliderRoot, a <label for> with text that points at the id of the input, or a Label in a FormField.';

const attrs = useAttrs();
const field = useFormFieldContext();
const baseId = useId();
const themeAttrs = useThemeAttrs(sliderAnatomy);
const config = useSliderConfig(() => ({ labels: props.labels }));
const locale = useLocale(() => props.locale);
const model = useDefaultModel(props, 'modelValue', props.defaultValue);

const inputs: (HTMLInputElement | null)[] = [];
const firstInput = shallowRef<HTMLInputElement | null>(null);
const gesture = shallowRef<SliderGesture | null>(null);
const touchedState = ref(false);
const dirtyState = ref(false);
// What the thumbs say about themselves; `undefined` until the first one mounts.
const thumbs = shallowRef<readonly SliderThumbGetter[]>();

const participation = useFormParticipation({
  elementRef: firstInput,
  getValue: () => String(shown.value[0] ?? 0),
  onReset: () => {
    touchedState.value = false;
    dirtyState.value = false;
    // Nothing changes when the value shown, or the value held (before `min` and `max`), is already the mount value.
    const current = [parts.value.shown, model.value ?? parts.value.shown];
    if (!current.some((value) => isSameSliderValue(value, mountValue))) model.value = mountValue;
    syncInputs();
  },
});

const rootElement = useTemplateRef<ComponentPublicInstance>('root');
const focused = useFocusedFact(
  computed(() => rootElementOf(rootElement.value)),
  () => props.disabled === true || participation.fieldsetDisabled.value,
  field,
);
const primary = useFieldControl(
  field,
  firstInput,
  () => parts.value.control,
  'gets no generated id and no description from the field, and its state does not reach the field',
);

const state = computed<MachineProps>(() => ({
  baseId,
  id: nonEmpty(props.id),
  ariaDescribedBy: props.ariaDescribedby,
  name: props.name,
  value: model.value,
  min: props.min,
  max: props.max,
  step: props.step,
  largeStep: props.largeStep,
  minStepsBetweenThumbs: props.minStepsBetweenThumbs,
  orientation: props.orientation,
  format: props.format,
  locale: locale.value,
  labels: config.value.labels,
  ariaLabel: props.ariaLabel,
  ariaLabelledBy: props.ariaLabelledby,
  form: props.form,
  disabled: props.disabled === true || participation.fieldsetDisabled.value,
  readOnly: props.readonly,
  required: props.required,
  invalid: props.invalid,
  pending: props.pending,
  touched: props.touched ?? touchedState.value,
  dirty: props.dirty ?? dirtyState.value,
  submitted: props.submitted ?? participation.submitted.value,
  focused: focused.value,
  hidden: props.hidden,
  thumbs: thumbs.value && [0, 1].map((place) => ({ id: thumbs.value?.find((get) => get().index === place)?.().id })),
  thumbCount: thumbs.value?.length,
  gesture: gesture.value,
}));
const fieldArg = computed(() =>
  field
    ? { ids: primary.value ? field.ids.value : undefined, state: field.own.value, hasLabel: field.hasLabel.value }
    : undefined,
);

/** The root renders no handler, so the props it computes need no `send`. */
const ignore = (): void => undefined;
const parts = computed(() => getSliderProps(state.value, ignore, fieldArg.value));
const shown = computed(() => sliderValues(parts.value.shown));
// What a form reset restores: the value shown at mount, so an off-grid or out-of-range value comes back repaired.
const mountValue: SliderValue = parts.value.shown;

useUnnamedWarning('Slider', firstInput, { fix: NAME_FIX });

useIssueLog(computed(() => parts.value.issues));

/** Writes the shown value to every input that differs: after a reset, and after a change that the parent answers with another value. */
function syncInputs(): void {
  void nextTick(() => {
    inputs.forEach((input, index) => {
      const value = String(shown.value[index] ?? 0);
      if (input && input.value !== value) input.value = value;
    });
  });
}

function dispatch(event: SliderEvent): SliderTransition {
  const result = transitionSlider(state.value, event);
  if (result.gesture !== undefined) gesture.value = result.gesture;
  if (result.value !== undefined) {
    dirtyState.value = true;
    model.value = result.value; // emits update:modelValue
    syncInputs();
  }
  if (result.commit !== undefined) emit('valueCommit', result.commit);
  if (result.focus !== undefined) inputs[result.focus]?.focus({ preventScroll: true });
  if (result.writeBack !== undefined) {
    const input = inputs[result.writeBack];
    if (input) input.value = String(shown.value[result.writeBack] ?? 0);
  }
  return result;
}

function setInput(place: SliderThumbIndex, node: HTMLInputElement | null): void {
  inputs[place] = node;
  if (place === 0) firstInput.value = node;
}

function registerThumb(thumb: SliderThumbGetter): () => void {
  thumbs.value = [...(thumbs.value ?? []), thumb];
  return () => {
    thumbs.value = thumbs.value?.filter((other) => other !== thumb);
  };
}

provide(SLIDER_KEY, {
  state,
  field: fieldArg,
  dispatch,
  gesture,
  orientation: computed(() => props.orientation),
  setInput,
  registerThumb,
});

function reset(): void {
  touchedState.value = false;
  dirtyState.value = false;
  participation.clearSubmitted();
}

// The attrs are not reactive, so the template reads them through a function. `role` is the machine's.
const bound = (): Record<string, unknown> =>
  mergeProps(
    themeAttrs.value.root,
    omit(attrs, 'role'),
    {
      onFocusin: () => {
        focused.value = true;
      },
      onFocusout: (event: FocusEvent) => {
        // Moving between the two thumbs does not leave the Slider.
        if (event.currentTarget instanceof Node && event.currentTarget.contains(event.relatedTarget as Node | null)) {
          return;
        }
        focused.value = false;
        touchedState.value = true;
        emit('blur', event);
      },
    },
    { ...parts.value.root },
  );

defineExpose({
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <SliderRoot ref="volume" v-model="level" aria-label="Volume" />
   * <!-- In the script: const volume = useTemplateRef('volume'); then volume.value?.element is the root. -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return rootElementOf(rootElement.value);
  },
  /**
   * Moves the focus to the first thumb.
   *
   * @example
   * <!-- In the script: volume.value?.focus(); -->
   *
   * @cckSemantic none
   * @cckParity The handle of the root element.
   */
  focus(options?: FocusOptions): void {
    inputs[0]?.focus(options);
  },
  /**
   * Clears the touched, dirty and submitted facts that the Slider tracks. The value stays, and nothing is emitted.
   *
   * @example
   * <!-- In the script: volume.value?.reset(); -->
   *
   * @cckSemantic slider.reset
   */
  reset,
});
</script>

<template>
  <Primitive ref="root" v-bind="bound()" :as="as" :as-child="asChild" :priority-attrs="['data-orientation', 'role']">
    <slot />
  </Primitive>
</template>
