<script setup lang="ts" generic="T extends string = string, M extends boolean = false">
import {
  computed,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  ref,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
  type ModelRef,
  type VNode,
} from 'vue';
import {
  getToggleGroupProps,
  isToggleGroupValueShapeValid,
  toggleGroupAnatomy,
  TOGGLE_GROUP_NAME_WARNING,
  transitionToggleGroup,
  type ToggleGroupEvent,
  type ToggleGroupItem,
  type ToggleGroupState,
} from '@cocokits/machines/toggle-group';
import { sortByDomOrder } from '@cocokits/utils';
import { isDevelopment, Primitive, useFormParticipation, useThemeAttrs } from '@cocokits/vue-core';
import { FORM_FIELD_KEY, nonEmpty, useFormFieldContext } from '../internal/form-field-context';
import { formHiddenEntries, formHiddenInputs } from '../internal/form-hidden-inputs';
import { toVueListeners } from '../internal/listeners';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { TOGGLE_GROUP_KEY, type ToggleGroupRegistration } from '../internal/toggle-group-context';
import { useDefaultModel } from '../internal/use-default-model';
import { useFieldControl } from '../internal/use-field-control';
import { useToggleGroupConfig } from './toggle-group.config';
import type { ToggleGroupEmits, ToggleGroupProps } from './toggle-group.types';

defineOptions({ name: 'CckToggleGroup', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the config, the field and the fieldset decide.
const props = withDefaults(defineProps<ToggleGroupProps<T, M>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  disallowEmpty: undefined,
  orientation: undefined,
  loop: true,
  disabled: undefined,
  name: undefined,
  form: undefined,
  required: undefined,
  touched: undefined,
  submitted: undefined,
  as: 'div',
  asChild: false,
});
// `update:modelValue` is emitted by the model.
const emit = defineEmits<ToggleGroupEmits<T, M>>();
defineSlots<{
  /**
   * The Toggles, in any markup. When not set, the group is empty.
   *
   * @example
   * <ToggleGroup v-model="align" aria-label="Alignment">
   *   <Toggle value="left">Left</Toggle>
   *   <Toggle value="right">Right</Toggle>
   * </ToggleGroup>
   */
  default?(): unknown;
}>();

type Value = string | readonly string[] | null | undefined;

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(toggleGroupAnatomy);
const config = useToggleGroupConfig(() => ({ disallowEmpty: props.disallowEmpty }));
const model = useDefaultModel(props as Record<string, unknown>, 'modelValue', props.defaultValue) as ModelRef<Value>;
const multiple = computed(() => (props.multiple as boolean | undefined) === true);
const emptyValue = (): Value => (multiple.value ? [] : null);
/** A list is copied, so a later press cannot change it. */
const copyOf = (value: Value): Value => (typeof value === 'string' || value == null ? value : [...value]);
// The value the group starts with: a form reset returns to it.
const mountValue: Value = copyOf(model.value ?? emptyValue());

const field = useFormFieldContext();
const root = useTemplateRef<ComponentPublicInstance>('root');
const element = computed(() => rootElementOf(root.value) as HTMLElement | null);
// Set when the focus leaves the group; a `touched` you pass wins. A form reset clears it.
const touchedState = shallowRef(false);
// Set when a hidden input blocked a submit of the owner form; a form reset clears it.
const blocked = shallowRef(false);
// A new key makes the hidden inputs again, so the browser's reset (which clears them) cannot leave one empty.
const inputsKey = ref(0);
const stringOf = (attr: unknown): string | undefined => (typeof attr === 'string' ? attr : undefined);

const registry = new Set<ToggleGroupRegistration>();
// The registered Toggles in document order. Empty on the server and in the first client render, so the markup matches.
const items = shallowRef<readonly ToggleGroupItem[]>([]);
const mounted = shallowRef(false);
let lastReset: Event | undefined;

const state = computed<ToggleGroupState>(() => ({
  value: model.value ?? null,
  multiple: multiple.value,
  disallowEmpty: config.value.disallowEmpty,
  items: items.value,
  name: nonEmpty(props.name),
  // A disabling fieldset disables the first Toggle, which stands for the group.
  disabled: participation.fieldsetDisabled.value ? true : props.disabled,
  required: props.required,
  touched: props.touched ?? touchedState.value,
  submitted: props.submitted ?? (blocked.value || formSubmitted.value),
  orientation: props.orientation,
  loop: props.loop,
  mounted: mounted.value,
  id: nonEmpty(stringOf(attrs.id)),
  ariaLabel: stringOf(attrs['aria-label']),
  ariaLabelledBy: stringOf(attrs['aria-labelledby']),
  ariaDescribedBy: stringOf(attrs['aria-describedby']),
}));

const sameItems = (a: readonly ToggleGroupItem[], b: readonly ToggleGroupItem[]): boolean =>
  a.length === b.length &&
  a.every((item, index) => item.value === b.at(index)?.value && item.disabled === b.at(index)?.disabled);

/** The first Toggle's native button stands for the group in the owner form (submit attempt). */
const firstButton = shallowRef<HTMLButtonElement | null>(null);

function refresh(): void {
  const byElement = new Map(
    [...registry].flatMap((entry) => {
      const toggle = entry.element();
      return toggle ? [[toggle, entry] as const] : [];
    }),
  );
  const ordered = sortByDomOrder([...byElement.keys()]);
  const next = ordered.flatMap((toggle): ToggleGroupItem[] => {
    const entry = byElement.get(toggle);
    return entry ? [{ value: entry.value(), disabled: entry.disabled() }] : [];
  });
  if (!sameItems(items.value, next)) items.value = next;
  const first = ordered.at(0);
  firstButton.value = first?.tagName === 'BUTTON' ? (first as HTMLButtonElement) : null;
}

function register(entry: ToggleGroupRegistration): () => void {
  registry.add(entry);
  refresh();
  return () => {
    registry.delete(entry);
    refresh();
  };
}

// The owner form was submitted (also a `novalidate` one, which blocks nothing); a form reset clears it.
const participation = useFormParticipation({ elementRef: firstButton, getValue: () => '' });
const formSubmitted = participation.submitted;

/** The element of the registered Toggle with this value. */
function elementOf(value: string): HTMLElement | null {
  for (const entry of registry) if (entry.value() === value) return entry.element();
  return null;
}

/** The value of the registered Toggle that is, or holds, the target of the event. */
function currentOf(event: Event): string | undefined {
  for (const entry of registry) {
    const toggle = entry.element();
    if (toggle && event.target instanceof Node && toggle.contains(event.target)) return entry.value();
  }
  return undefined;
}

function setValue(value: Value): void {
  model.value = value; // emits update:modelValue
}

const sameValue = (a: Value, b: Value): boolean =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((entry, index) => entry === b[index])
    : (a ?? null) === (b ?? null);

function press(value: string | undefined, event: Event): void {
  const result = transitionToggleGroup(state.value, { type: 'TOGGLE.PRESS', value, event });
  if ('value' in result) setValue(result.value);
}

function formReset(event: Event): void {
  // Every Toggle of the group reports the same reset.
  if (event === lastReset) return;
  lastReset = event;
  touchedState.value = false;
  blocked.value = false;
  inputsKey.value += 1;
  if (!sameValue(model.value, mountValue)) setValue(copyOf(mountValue));
}

function dispatch(event: ToggleGroupEvent): void {
  const result = transitionToggleGroup(state.value, event);
  if (result.focus !== undefined) elementOf(result.focus)?.focus();
}

const primary = useFieldControl(
  field,
  element,
  () => parts.value.control,
  'gets no generated id and no description from the field, and its state does not reach the field',
);

const parts = computed(() =>
  getToggleGroupProps(
    state.value,
    dispatch,
    field
      ? { ids: primary.value ? field.ids.value : undefined, state: field.own.value, hasLabel: field.hasLabel.value }
      : undefined,
  ),
);

onMounted(() => {
  mounted.value = true;
  refresh();
});
onUpdated(refresh);

// Development: one error for a value of the wrong shape, one warning for a group nothing names.
let shapeReported = false;
function checkShape(): void {
  if (!isDevelopment() || shapeReported || isToggleGroupValueShapeValid(state.value)) return;
  shapeReported = true;
  console.error(
    multiple.value
      ? 'CocoKits: a ToggleGroup with multiple needs a list as its value, so nothing is pressed. Pass an array.'
      : 'CocoKits: a ToggleGroup needs a text or null as its value, so nothing is pressed. Pass a string, or use multiple.',
  );
}
onMounted(checkShape);
watch(() => [model.value, props.multiple], checkShape);
// One frame after mount, so a Label that commits late has named the group.
onMounted(() => {
  if (!isDevelopment() || typeof requestAnimationFrame !== 'function') return;
  const frame = requestAnimationFrame(() => {
    if (!parts.value.named) console.warn(TOGGLE_GROUP_NAME_WARNING);
  });
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
  });
});

// The group is the field's control: a control inside it leaves the field alone.
provide(FORM_FIELD_KEY, undefined);
provide(TOGGLE_GROUP_KEY, {
  facts: (item) => parts.value.toggle(item),
  register,
  refresh,
  press,
  formReset,
});

// A consumer's keydown runs first (`mergeProps` chains it before ours); the machine skips a vetoed key.
function onKeydown(event: KeyboardEvent): void {
  parts.value.root.onKeyDown(event, currentOf(event));
}
function onFocusout(event: FocusEvent): void {
  if (event.relatedTarget instanceof Node && element.value?.contains(event.relatedTarget)) return;
  touchedState.value = true;
  emit('blur', event);
}

/** The tab stop of the group: the Toggle that gets the focus back after a blocked submit. */
function focusStop(): void {
  const stop = items.value.find((item) => parts.value.toggle(item).tabIndex === 0);
  if (stop?.value !== undefined) elementOf(stop.value)?.focus();
}
// A hidden input blocked a submit of the owner form.
function onInvalidCapture(): void {
  blocked.value = true;
  // The browser focuses the invalid hidden input right after the event, so the tab stop takes the focus back.
  focusStop();
  setTimeout(focusStop, 0);
}

const bound = computed(() =>
  mergeProps(themeAttrs.value.root, attrs, omit(toVueListeners(parts.value.root), 'onKeydown'), {
    onKeydown,
    onFocusout,
  }),
);
const priorityAttrs = [
  'role',
  'id',
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
  'aria-required',
  'aria-disabled',
  'aria-invalid',
  'aria-orientation',
  'data-disabled',
  'data-required',
  'data-invalid',
  'data-orientation',
  'data-multiple',
];

/** The hidden native inputs: with a `name` or `required`, one per pressed value. */
function hiddenInputs(): VNode[] {
  return formHiddenInputs({
    entries: formHiddenEntries(parts.value.formInput, multiple.value),
    formInput: parts.value.formInput,
    form: props.form,
    autocomplete: 'off',
    generation: inputsKey.value,
    onInvalid: onInvalidCapture,
  });
}
/** Renders nodes made in the parent's render, so a changed slot re-renders them. */
const Nodes = (nodeProps: { nodes: VNode[] }): VNode[] => nodeProps.nodes;
const withInputs = (hostChildren: VNode[] = []): VNode[] => [...hostChildren, ...hiddenInputs()];

defineExpose({
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <ToggleGroup ref="bar" v-model="align" aria-label="Alignment">...</ToggleGroup>
   * <!-- In the script: const bar = useTemplateRef('bar'); then bar.value?.element is the root. -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return rootElementOf(root.value);
  },
});
</script>

<template>
  <Primitive
    ref="root"
    v-bind="bound"
    :as="as"
    :as-child="asChild"
    :priority-attrs="priorityAttrs"
    :as-child-content="withInputs"
  >
    <slot />
    <Nodes v-if="!asChild" :nodes="hiddenInputs()" />
  </Primitive>
</template>
