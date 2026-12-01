<script setup lang="ts" generic="K extends AccordionType = AccordionType">
import {
  AccordionRoot as BaseAccordionRoot,
  type AccordionRootEmits,
  type AccordionType,
} from '@cocokits/vue/accordion';
import { provideThemeOptions } from '@cocokits/vue-core';
import type { AccordionRootProps } from './accordion.types';
import { forwardModels } from './forward-models';

defineOptions({ name: 'AccordionRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<AccordionRootProps<K>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  type: undefined,
  collapsible: undefined,
  disabled: undefined,
  orientation: undefined,
  dir: undefined,
  unmountOnHide: undefined,
  as: undefined,
  asChild: undefined,
  variant: undefined,
  size: undefined,
  togglePosition: undefined,
  hideToggle: undefined,
});
const emit = defineEmits<AccordionRootEmits<K>>();

defineSlots<{
  /** The items. It receives `modelValue`. */
  default?(props: {
    /**
     * The open value: the value of the open item in `single` mode (`undefined` when none is open), the list of
     * open values in `multiple` mode.
     *
     * @cckSemantic none
     * @cckParity Slot prop: the model of the root.
     * @remarks Slot prop: the model of the root.
     */
    modelValue: K extends 'multiple' ? string[] : string | undefined;
  }): unknown;
}>();

// The base root decides between controlled, local state and `defaultValue`: it gets the model only as the consumer wrote it.
const models = forwardModels(props, {
  modelValue: (value: K extends 'multiple' ? string[] : string | undefined) => {
    emit('update:modelValue', value);
  },
});

provideThemeOptions('accordion', () => ({
  variant: props.variant,
  size: props.size,
  togglePosition: props.togglePosition,
  hideToggle: props.hideToggle,
}));
</script>

<template>
  <BaseAccordionRoot
    v-bind="models()"
    :default-value="defaultValue"
    :type="type"
    :collapsible="collapsible"
    :disabled="disabled"
    :orientation="orientation"
    :dir="dir"
    :unmount-on-hide="unmountOnHide"
    :as="as"
    :as-child="asChild"
  >
    <template #default="slotProps">
      <slot v-bind="slotProps" />
    </template>
  </BaseAccordionRoot>
</template>
