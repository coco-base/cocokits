<script setup lang="ts">
import {
  computed,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  useAttrs,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
} from 'vue';
import { getToggleProps, toggleAnatomy } from '@cocokits/machines/toggle';
import { isDevelopment, Primitive, useFormParticipation, useThemeAttrs } from '@cocokits/vue-core';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { useToggleGroupContext } from '../internal/toggle-group-context';
import { useDefaultModel } from '../internal/use-default-model';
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
const root = useTemplateRef<ComponentPublicInstance>('root');
const element = (): HTMLElement | null => rootElementOf(root.value) as HTMLElement | null;
// Only the native `button` is a button; any other tag or component is not.
const native = computed(() => !props.asChild && props.as === 'button');
const button = computed(() => {
  const rendered = element();
  return native.value && rendered?.tagName === 'BUTTON' ? (rendered as HTMLButtonElement) : null;
});

const participation = useFormParticipation({
  elementRef: button,
  getValue: () => button.value?.value ?? '',
  // Every Toggle of a group hears the reset; the group answers once.
  onReset: (event) => group?.formReset(event),
});

const ownDisabled = (): boolean => props.disabled === true || participation.fieldsetDisabled.value;
const parts = computed(() =>
  getToggleProps({
    element: native.value ? 'button' : 'other',
    pressed: model.value === true,
    disabled: ownDisabled(),
    group: group?.facts({ value: props.value, disabled: ownDisabled() }),
  }),
);
const isDisabled = computed(() => parts.value.disabled === true || parts.value['aria-disabled'] === 'true');

let unregister: (() => void) | undefined;
onMounted(() => {
  unregister = group?.register({
    value: () => props.value,
    disabled: ownDisabled,
    fieldsetDisabled: () => participation.fieldsetDisabled.value,
    element: () => element() ?? button.value,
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
useUnnamedWarning(
  'Toggle',
  {
    get value() {
      return element();
    },
  },
  {
    level: 'error',
    fix: 'Put the label text inside it, or add an aria-label or an aria-labelledby that points to an element with text.',
  },
);

/** A consumer `@click` runs first (it is earlier in the merge) and may veto with `preventDefault()`. */
function onClick(event: MouseEvent): void {
  if (event.defaultPrevented || isDisabled.value) return;
  if (group) group.press(props.value, event);
  else model.value = !model.value; // emits update:modelValue
}

/** `tabIndex` is a DOM property name; the attribute is what the server renders. */
const machineAttrs = (): Record<string, unknown> => ({
  ...omit(parts.value, 'class', 'tabIndex'),
  tabindex: parts.value.tabIndex,
});
const priorityAttrs = computed(() => Object.keys(machineAttrs()));
// The attrs are not reactive, so the template reads them through a function. The machine's facts win.
const bound = (): Record<string, unknown> =>
  mergeProps(
    omit(attrs, 'class'),
    themeAttrs.value.root,
    { type: native.value ? (attrs.type ?? 'button') : undefined },
    machineAttrs(),
    { class: [parts.value.class, attrs.class] },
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
    return element();
  },
});
</script>

<template>
  <Primitive ref="root" v-bind="bound()" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot />
  </Primitive>
</template>
