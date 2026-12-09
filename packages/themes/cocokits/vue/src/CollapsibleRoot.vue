<script setup lang="ts">
import { CollapsibleRoot as BaseCollapsibleRoot, type CollapsibleRootEmits } from '@cocokits/vue/collapsible';
import { provideThemeOptions } from '@cocokits/vue-core';
import type { CollapsibleRootProps } from './collapsible.types';
import { forwardModels } from './forward-models';

defineOptions({ name: 'CollapsibleRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<CollapsibleRootProps>(), {
  open: undefined,
  openModifiers: undefined,
  defaultOpen: undefined,
  disabled: undefined,
  as: undefined,
  asChild: undefined,
  togglePosition: undefined,
});
const emit = defineEmits<CollapsibleRootEmits>();

defineSlots<{
  /** The parts: a trigger and the content. It receives `open`. */
  default?(props: {
    /**
     * Whether the content is open.
     *
     * @cckSemantic none
     * @cckParity Slot prop: the state of the root.
     * @remarks Slot prop: the state of the root.
     */
    open: boolean;
  }): unknown;
}>();

// The base root decides between controlled, local state and `defaultOpen`: it gets the model only as the consumer wrote it.
const models = forwardModels(props, {
  open: (value: boolean) => {
    emit('update:open', value);
  },
});

provideThemeOptions('collapsible', () => ({ togglePosition: props.togglePosition }));
</script>

<template>
  <BaseCollapsibleRoot v-bind="models()" :default-open="defaultOpen" :disabled="disabled" :as="as" :as-child="asChild">
    <template #default="slotProps">
      <slot v-bind="slotProps" />
    </template>
  </BaseCollapsibleRoot>
</template>
