<script setup lang="ts">
import {
  computed,
  mergeProps,
  nextTick,
  onMounted,
  shallowRef,
  useAttrs,
  watch,
  type ComponentPublicInstance,
  type ComputedRef,
} from 'vue';
import { isFocused, moveFocusInFrame } from '@cocokits/cdk/focus';
import { TIME_FIELD_DEFAULT_LABELS, getTimeFieldUnits } from '@cocokits/machines/time-field';
import { resolveFormFieldState } from '@cocokits/machines/form-field';
import {
  createTimePickerState,
  getTimePickerProps,
  timePickerAnatomy,
  transitionTimePicker,
  type TimePickerEvent,
  type TimePickerParts,
  type TimePickerState,
} from '@cocokits/machines/time-picker';
import { Primitive, isDevelopment, useLocale, useThemeAttrs } from '@cocokits/vue-core';
import { useFormFieldContext } from '../internal/form-field-context';
import { isSameDateInput } from '../internal/is-same-date-input';
import { Nodes } from '../internal/own-content';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { provideSegmentedField, useSegmentedField } from '../internal/segmented-field';
import type { SegmentedFieldHandle } from '../internal/segmented-field.types';
import { useTimeFieldConfig } from '../internal/time-field-config';
import { useDefaultModel } from '../internal/use-default-model';
import { useLockableOpen } from '../internal/use-lockable-open';
import { useTimePickerConfig } from './time-picker.config';
import { provideTimePicker } from './time-picker.context';
import TimePickerContent from './TimePickerContent.vue';
import TimePickerField from './TimePickerField.vue';
import TimePickerTrigger from './TimePickerTrigger.vue';
import type { TimePickerRootEmits, TimePickerRootProps } from './time-picker.types';

defineOptions({ name: 'CckTimePickerRoot', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the field's and the fieldset's facts decide.
const props = withDefaults(defineProps<TimePickerRootProps>(), {
  id: undefined,
  ariaDescribedby: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  modelValue: undefined,
  defaultValue: undefined,
  open: undefined,
  defaultOpen: undefined,
  min: undefined,
  max: undefined,
  interval: undefined,
  options: undefined,
  optionConfig: undefined,
  locale: undefined,
  labels: undefined,
  granularity: undefined,
  hourCycle: undefined,
  name: undefined,
  form: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  invalid: undefined,
  pending: undefined,
  hidden: undefined,
  touched: undefined,
  dirty: undefined,
  submitted: undefined,
  as: 'div',
});
const emit = defineEmits<TimePickerRootEmits>();

defineSlots<{
  /**
   * The parts of the picker. When not set, the root draws the field, the trigger and the list.
   *
   * @example
   * <TimePickerRoot aria-label="Start">
   *   <TimePickerField />
   *   <TimePickerTrigger><TimePickerTriggerIcon /></TimePickerTrigger>
   *   <TimePickerContent />
   * </TimePickerRoot>
   * @cckSemantic time-picker.default
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(timePickerAnatomy);
const timeConfig = useTimeFieldConfig(() => ({
  ...(props.granularity === undefined ? {} : { granularity: props.granularity }),
  ...(props.hourCycle === undefined ? {} : { hourCycle: props.hourCycle }),
}));
const config = useTimePickerConfig(() => ({
  ...(props.labels === undefined ? {} : { labels: props.labels }),
  ...(props.optionConfig === undefined ? {} : { optionConfig: props.optionConfig }),
}));
const locale = useLocale(() => props.locale);
const model = useDefaultModel(props, 'modelValue', props.defaultValue, { isSameValue: isSameDateInput });
const field = useFormFieldContext();

// A server render reads no clock and asks `optionConfig` nothing: it draws no option.
const onServer = typeof document === 'undefined';
// The clock, read when the list opens: it gives the day of a time chosen while the value is empty.
const today = shallowRef(onServer ? new Date(0) : new Date());
const highlighted = shallowRef<string | undefined>(undefined);
const reveal = shallowRef(0);
const mounted = shallowRef(false);
const rootElement = shallowRef<HTMLElement | null>(null);
const triggerElement = shallowRef<HTMLElement | null>(null);
const contentElement = shallowRef<HTMLElement | null>(null);
// Whether the dismiss layer of the list answers Escape.
const layerActive = shallowRef(false);
// A press outside is being decided: the focus move it causes must not close the list on its own.
let focusOutHeld = false;
// The open state a request set before its render: a second request of the same key sees it.
const forcedOpen = shallowRef<boolean | null>(null);
let expectedOpen: boolean | null = null;

const handle: SegmentedFieldHandle<'option'> = useSegmentedField<'option'>({
  componentName: 'TimePicker',
  model,
  form: () => props.form,
  context: () => ({
    anatomy: timePickerAnatomy,
    units: getTimeFieldUnits(locale.value, timeConfig.value.granularity, timeConfig.value.hourCycle),
    locale: locale.value,
    hourCycle: timeConfig.value.hourCycle,
    labels: { ...TIME_FIELD_DEFAULT_LABELS, ...timeConfig.value.labels },
    min: props.min,
    max: props.max,
    name: props.name,
    id: props.id,
    ariaLabel: props.ariaLabel,
    ariaLabelledBy: props.ariaLabelledby,
    ariaDescribedBy: props.ariaDescribedby,
    disabled: props.disabled,
    readOnly: props.readonly,
    required: props.required,
    invalid: props.invalid,
    pending: props.pending,
    touched: props.touched,
    dirty: props.dirty,
    submitted: props.submitted,
    hidden: props.hidden,
  }),
  // Alt+ArrowDown and Escape are the picker's; every other key is the engine's.
  onKeyDown: (event) => !layerAnswers(event) && parts.value.segmentKeyDown(event),
  onFocus: (event) => {
    emit('focus', event);
  },
  // Focus left the segments and the trigger: an open list closes without a choice.
  onBlur: (event) => {
    if (!focusOutHeld) send({ type: 'LIST.DISMISS', reason: 'blur', event });
    emit('blur', event);
  },
});
provideSegmentedField(handle);

// By the picker itself, its FormField or a fieldset. The state of the machine holds the open state, so it is not asked.
const locked = computed(() => {
  const { disabled, readOnly } = resolveFormFieldState(field?.own.value, {
    disabled: props.disabled === true || handle.fieldsetDisabled.value,
    readOnly: props.readonly,
  });
  return disabled || readOnly;
});
// The machine lists the options, because it drops one whose value is no time. A generated list is never empty.
const noOption = computed(
  () =>
    props.options !== undefined &&
    createTimePickerState({
      locale: locale.value,
      value: null,
      generatedId: '',
      options: props.options,
      today: today.value,
    }).listItems().length === 0,
);
// A list without an option closes like a locked one: nothing is reported, and a bound `open` opens it once it has one.
const cannotOpen = computed(() => locked.value || noOption.value);
const { open: openState, setOpen } = useLockableOpen(props, () => cannotOpen.value);
const isOpen = computed(() => !cannotOpen.value && (forcedOpen.value ?? openState.value));

const state: ComputedRef<TimePickerState> = computed(() =>
  createTimePickerState(
    {
      ...handle.context.value,
      segmentLabels: timeConfig.value.labels,
      granularity: timeConfig.value.granularity,
      hourCycle: timeConfig.value.hourCycle,
      labels: config.value.labels,
      interval: props.interval,
      fallbackInterval: config.value.interval,
      options: props.options,
      optionConfig: onServer ? undefined : config.value.optionConfig,
      today: today.value,
    },
    {
      segments: handle.state.value,
      open: isOpen.value,
      mounted: mounted.value,
      highlighted: isOpen.value ? highlighted.value : undefined,
    },
  ),
);

function send(event: TimePickerEvent): void {
  const now = new Date();
  const next = transitionTimePicker({ ...state.value, today: now }, event);
  if (next === null) return;
  if (next.highlight !== undefined) highlighted.value = next.highlight ?? undefined;
  if (next.reveal === true) reveal.value += 1;
  if (next.value !== undefined) handle.setValue(next.value, 'option');
  if (next.open) {
    const { open } = next.open;
    if (open) today.value = now;
    expectedOpen = open;
    setOpen(open, isOpen.value);
    forcedOpen.value = open;
    // The parent may have written `open` in its handler: after the render the model decides again.
    void nextTick(() => {
      forcedOpen.value = null;
      expectedOpen = null;
      // The close took the highlight away, so a list that stays open gets one again.
      if (!open && isOpen.value) syncOpen(true);
    });
  }
  if (next.focus === 'trigger') triggerElement.value?.focus();
  if (next.chosen !== undefined) emit('optionSelected', { value: next.chosen });
}

/** The open state that no request of the user made: the highlight follows it. */
function syncOpen(open: boolean): void {
  // The day of a choice is read now, as on an open from the picker.
  if (open) today.value = new Date();
  send({ type: 'OPEN.SYNC', open });
}

/** The dismiss layer of the open list answers Escape, so that the emits of the content can refuse it. */
function layerAnswers(event: KeyboardEvent): boolean {
  return event.key === 'Escape' && isOpen.value && layerActive.value;
}

const parts: ComputedRef<TimePickerParts> = computed(() => {
  const machine = getTimePickerProps(state.value, send);
  return {
    ...machine,
    trigger: {
      ...machine.trigger,
      onKeyDown: (event) => {
        if (!layerAnswers(event)) machine.trigger.onKeyDown(event);
      },
    },
  };
});

// Open from the start: the highlight follows it.
onMounted(() => {
  if (isOpen.value) send({ type: 'OPEN.SYNC', open: true });
});
// The highlight follows a value that changes while the list is open: typed, stepped or written from outside.
watch(
  () => handle.state.value.value?.getTime(),
  () => {
    send({ type: 'VALUE.SYNC' });
  },
);

/** Read only moves the focus off the trigger it disables. A read-only segment shows it only when asked to. */
function leaveTrigger(): void {
  const trigger = triggerElement.value;
  if (trigger !== null && isFocused(trigger) && handle.parts.value.root['data-readonly'] !== undefined) {
    const segment = rootElement.value?.querySelector<HTMLElement>('[role="spinbutton"]');
    moveFocusInFrame(segment, () => segment?.focus({ focusVisible: true }));
  }
}

// Opened or closed by code, by a lock or by the end of a lock, which reports nothing. A picker that cannot open is never
// open here, so the machine is not asked to open it.
watch([() => openState.value && !cannotOpen.value, locked], ([open, isLocked], [wasOpen]) => {
  if (isLocked) leaveTrigger();
  if (open === wasOpen || expectedOpen === open) return;
  syncOpen(open);
});

const logged = new Set<string>();
function report(): void {
  if (!isDevelopment()) return;
  for (const { level, message } of state.value.diagnostics) {
    if (logged.has(message)) continue;
    logged.add(message);
    if (level === 'error') console.error(message);
    else console.warn(message);
  }
}
onMounted(report);
watch(() => state.value.diagnostics, report, { flush: 'post' });

function setRoot(instance: Element | ComponentPublicInstance | null): void {
  handle.setRoot(instance);
  rootElement.value = (instance instanceof Element ? instance : rootElementOf(instance)) as HTMLElement | null;
}
function followTrigger(instance: unknown): void {
  triggerElement.value = rootElementOf(instance as ComponentPublicInstance | null) as HTMLElement | null;
}

provideTimePicker({
  handle,
  state,
  parts,
  open: isOpen,
  mounted,
  reveal,
  layerActive,
  rootElement,
  triggerElement,
  contentElement,
  anchorElement: computed(() => handle.anchor.value ?? rootElement.value),
  followTrigger,
  send,
  holdFocusOut: (held) => {
    focusOutHeld = held;
  },
});

const bound = computed(() =>
  mergeProps(handle.rootBound(omit(attrs, 'data-state'), themeAttrs.value.root), {
    'data-state': isOpen.value ? 'open' : 'closed',
  }),
);

defineExpose({
  /**
   * Moves the focus to the first editable segment. Does nothing before mount.
   *
   * @example
   * <TimePickerRoot ref="picker" aria-label="Start" />
   * <!-- In the script: const picker = useTemplateRef('picker'); then picker.value?.focus(). -->
   *
   * @cckSemantic *.focus
   */
  focus(options?: FocusOptions): void {
    handle.focus(options);
  },
  /**
   * Clears the touched, dirty and submitted state that the picker keeps itself and shows the value again. The value
   * does not change, and no `update:modelValue` is emitted.
   *
   * @example
   * <TimePickerRoot ref="picker" aria-label="Start" />
   * <!-- In the script: const picker = useTemplateRef('picker'); then picker.value?.reset(). -->
   *
   * @cckSemantic *.reset
   */
  reset(): void {
    handle.reset();
  },
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component. It is `null` before mount.
   *
   * @example
   * <TimePickerRoot ref="picker" aria-label="Start" />
   * <!-- In the script: const picker = useTemplateRef('picker'); then picker.value?.element is the root. -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return handle.element();
  },
});
</script>

<template>
  <Primitive :ref="setRoot" v-bind="bound" :as="as">
    <slot>
      <TimePickerField />
      <TimePickerTrigger />
      <TimePickerContent />
    </slot>
    <Nodes :nodes="handle.hiddenInputs()" />
  </Primitive>
</template>
