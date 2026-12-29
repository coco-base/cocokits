<script setup lang="ts">
import {
  computed,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  useAttrs,
  watch,
  type ComponentPublicInstance,
  type Ref,
} from 'vue';
import { getToggleProps, toggleAnatomy } from '@cocokits/machines/toggle';
import { isDevelopment, Primitive, useFormParticipation, useThemeAttrs } from '@cocokits/vue-core';
import { buttonPartKind, NON_NATIVE_DEFAULTS, nonNativePress } from '../internal/button-part';
import { liveElementRef } from '../internal/live-element';
import { omit } from '../internal/record';
import { useToggleGroupContext } from '../internal/toggle-group-context';
import { useDefaultModel } from '../internal/use-default-model';
import { useLostFocus } from '../internal/use-focused-fact';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import type { ToggleEmits, ToggleProps } from './toggle.types';

defineOptions({ name: 'CckToggle', inheritAttrs: false });

const props = withDefaults(defineProps<ToggleProps>(), {
  modelValue: undefined,
  defaultPressed: undefined,
  disabled: undefined,
  value: undefined,
  as: 'button',
  asChild: false,
});
// `update:modelValue` is emitted by the model.
defineEmits<ToggleEmits>();
defineSlots<{
  /**
   * The label or the icon of the Toggle. When not set, the Toggle is empty and needs `aria-label` or
   * `aria-labelledby` for its name. The label must not change with the state.
   *
   * @example
   * <Toggle v-model="bold" aria-label="Bold"><SvgIcon icon-name="bold" /></Toggle>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(toggleAnatomy);
const model = useDefaultModel(props, 'modelValue', props.defaultPressed);
// Inside a ToggleGroup the group owns the pressed state, the disabled state and the tab stop.
const group = useToggleGroupContext();
// Live, because an `asChild` child can swap its own root.
const { element, follow } = liveElementRef();
const setRoot = (instance: unknown): void => {
  follow(instance as ComponentPublicInstance | null);
};
const kind = computed(() => buttonPartKind(props.as, props.asChild));

const participation = useFormParticipation({
  // Any element hears a disabling fieldset; a `<button>`, also one of a child, hears the form too.
  elementRef: element as Readonly<Ref<HTMLButtonElement | null>>,
  getValue: () => (element.value as HTMLButtonElement | null)?.value ?? '',
  // Every Toggle of a group hears the reset; the group answers once.
  onReset: (event) => group?.formReset(event),
});

const ownDisabled = (): boolean => props.disabled === true || participation.fieldsetDisabled.value;
const parts = computed(() =>
  getToggleProps({
    element: kind.value === 'native' ? 'button' : 'other',
    pressed: model.value === true,
    disabled: ownDisabled(),
    group: group?.facts({ value: props.value, disabled: ownDisabled() }),
  }),
);
const isDisabled = computed(() => parts.value.disabled === true || parts.value['aria-disabled'] === 'true');

// For Firefox and WebKit, when the Toggle is disabled and moved in one render. A group around it hears the blur too.
useLostFocus(element, () => isDisabled.value);

let unregister: (() => void) | undefined;
onMounted(() => {
  unregister = group?.register({
    value: () => props.value,
    disabled: ownDisabled,
    fieldsetDisabled: () => participation.fieldsetDisabled.value,
    element: () => element.value,
  });
  if (isDevelopment() && group && !props.value) {
    console.error('CocoKits: a Toggle in a ToggleGroup has no value, so it can never be pressed. Give it a value.');
  }
});
onUpdated(() => {
  group?.refresh();
});
// A Toggle disabled by its own prop does not render again when a fieldset disables or enables it.
watch(participation.fieldsetDisabled, () => group?.refresh());
onBeforeUnmount(() => {
  unregister?.();
  unregister = undefined;
});
useUnnamedWarning('Toggle', element, {
  level: 'error',
  fix: 'Put the label text inside it, or add an aria-label or an aria-labelledby that points to an element with text.',
});

/** A consumer `@click` runs first (it is earlier in the merge) and may veto with `preventDefault()`. */
function onClick(event: MouseEvent): void {
  if (event.defaultPrevented || isDisabled.value) return;
  if (group) group.press(props.value, event);
  else model.value = !model.value; // emits update:modelValue
}

/** A disabled element that is not a native button gets no click, whoever listens. */
function guard(event: MouseEvent): void {
  if (!isDisabled.value || event.defaultPrevented) return;
  event.preventDefault();
  event.stopPropagation();
}

/**
 * `tabIndex` is a DOM property name; the attribute is what the server renders. An unset `role` or `tabindex` would
 * erase the author's one and the default of another element, so its key is left out.
 */
const machineAttrs = computed((): Record<string, unknown> => {
  const { role, tabIndex } = parts.value;
  return {
    ...omit(parts.value, 'class', 'role', 'tabIndex'),
    ...(role && { role }),
    ...(tabIndex !== undefined && { tabindex: tabIndex }),
  };
});
const priorityAttrs = computed(() => Object.keys(machineAttrs.value));
// The attrs are not reactive, so the template reads them through a function. The machine's facts win.
const bound = (): Record<string, unknown> =>
  mergeProps(
    kind.value === 'non-native' ? NON_NATIVE_DEFAULTS : {},
    omit(attrs, 'class'),
    themeAttrs.value.root,
    { type: kind.value === 'native' ? (attrs.type ?? 'button') : undefined },
    machineAttrs.value,
    { class: [parts.value.class, attrs.class] },
    kind.value === 'non-native' ? nonNativePress() : {},
    kind.value === 'native' ? {} : { onClickCapture: guard },
    { onClick },
  );

defineExpose({
  /**
   * The DOM element of the Toggle: the `<button>`, or the element of the `as` component or the `asChild` child. It
   * is `null` before mount.
   *
   * @example
   * <Toggle ref="bold" v-model="isBold" aria-label="Bold">B</Toggle>
   * <!-- In the script: const bold = useTemplateRef('bold'); then bold.value?.element is the element. -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return element.value;
  },
});
</script>

<template>
  <Primitive :ref="setRoot" v-bind="bound()" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot />
  </Primitive>
</template>
