<script setup lang="ts" generic="T extends string = string, M extends boolean = false">
import { provide, useTemplateRef } from 'vue';
import { ToggleGroup as BaseToggleGroup, type ToggleGroupEmits } from '@cocokits/vue/toggle-group';
import { provideThemeOptions } from '@cocokits/vue-core';
import { forwardModels } from './forward-models';
import { toggleGroupThemeKey } from './theme-keys';
import type { ToggleGroupProps } from './toggle-group.types';

defineOptions({ name: 'ToggleGroup' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<ToggleGroupProps<T, M>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  multiple: undefined,
  disallowEmpty: undefined,
  orientation: undefined,
  loop: undefined,
  disabled: undefined,
  name: undefined,
  form: undefined,
  required: undefined,
  touched: undefined,
  submitted: undefined,
  as: undefined,
  asChild: undefined,
  variant: undefined,
  size: undefined,
  color: undefined,
});
const emit = defineEmits<ToggleGroupEmits<T, M>>();

defineSlots<{
  /** The Toggles, in any markup. When not set, the group is empty. */
  default?(): unknown;
}>();

// The base decides between controlled, local state and the start value: it gets the model only as the consumer wrote it.
const models = forwardModels(props, {
  modelValue: (value: never) => {
    emit('update:modelValue', value);
  },
});

const base = useTemplateRef<{ readonly element: Element | null }>('base');

defineExpose({
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @cckSemantic none
   * @remarks Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return base.value?.element ?? null;
  },
});

const inherited = () => ({ size: props.size, color: props.color });
provideThemeOptions('toggle-group', () => ({ variant: props.variant, ...inherited() }));
// The Toggles inside that set no option of their own take these; the group `variant` is its own look.
provide(toggleGroupThemeKey, inherited);
</script>

<template>
  <BaseToggleGroup
    ref="base"
    v-bind="models()"
    :default-value="defaultValue"
    :multiple="multiple"
    :disallow-empty="disallowEmpty"
    :orientation="orientation"
    :loop="loop"
    :disabled="disabled"
    :name="name"
    :form="form"
    :required="required"
    :touched="touched"
    :submitted="submitted"
    :as="as"
    :as-child="asChild"
    @blur="(event: FocusEvent) => emit('blur', event)"
  >
    <slot />
  </BaseToggleGroup>
</template>
