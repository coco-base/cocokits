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
import { TIME_FIELD_DEFAULT_LABELS, getTimeFieldUnits } from '@cocokits/machines/time-field';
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
import { Nodes } from '../internal/own-content';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { provideSegmentedField, useSegmentedField } from '../internal/segmented-field';
import type { SegmentedFieldHandle } from '../internal/segmented-field.types';
import { useTimeFieldConfig } from '../internal/time-field-config';
import { useDefaultModel } from '../internal/use-default-model';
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
const model = useDefaultModel(props, 'modelValue', props.defaultValue);
const openModel = useDefaultModel(props, 'open', props.defaultOpen ?? false);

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
  onKeyDown: (event) => parts.value.segmentKeyDown(event),
  onFocus: (event) => {
    emit('focus', event);
  },
  // Focus left the segments and the trigger: an open list closes without a choice.
  onBlur: (event) => {
    send({ type: 'LIST.DISMISS', reason: 'blur', event });
    emit('blur', event);
  },
});
provideSegmentedField(handle);

// From the root props: they carry the facts of the FormField and the fieldset too.
const interactive = computed(() => {
  const { root } = handle.parts.value;
  return root['data-disabled'] === undefined && root['data-readonly'] === undefined;
});
const isOpen = computed(() => interactive.value && (forcedOpen.value ?? openModel.value) === true);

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
    forcedOpen.value = open;
    openModel.value = open;
    // After the render the parent may have refused: the model decides again.
    void nextTick(() => {
      forcedOpen.value = null;
      expectedOpen = null;
    });
  }
  if (next.focus === 'trigger') triggerElement.value?.focus();
}

const parts: ComputedRef<TimePickerParts> = computed(() => getTimePickerProps(state.value, send));

// The open model set from code: the highlight follows it, and a picker that cannot open closes it again.
onMounted(() => {
  if (openModel.value === true) send({ type: 'OPEN.SYNC', open: true });
});
// The highlight follows a value that changes while the list is open: typed, stepped or written from outside.
watch(
  () => handle.state.value.value?.getTime(),
  () => {
    send({ type: 'VALUE.SYNC' });
  },
);

function closeForLock(): void {
  if (openModel.value) openModel.value = false;
  const trigger = triggerElement.value;
  if (
    trigger !== null &&
    trigger.ownerDocument.activeElement === trigger &&
    handle.parts.value.root['data-readonly'] !== undefined
  ) {
    rootElement.value?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
  }
}

// One watch for both, so that a change of the two in the same update reports one close. A picker that stops being
// interactive closes its list; read only moves the focus off the trigger it disables.
watch([openModel, interactive], ([value, now], [previous, was]) => {
  if (was && !now) {
    closeForLock();
    return;
  }
  const open = value === true;
  if (value === previous || expectedOpen === open) return;
  // Opened from code: the day of the choice is read now, as on an open from the picker.
  if (open) today.value = new Date();
  send({ type: 'OPEN.SYNC', open });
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
  rootElement,
  triggerElement,
  contentElement,
  anchorElement: computed(() => handle.anchor.value ?? rootElement.value),
  followTrigger,
  send,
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
