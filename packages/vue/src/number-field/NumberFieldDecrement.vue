<script setup lang="ts">
import { Primitive } from '@cocokits/vue-core';
import { Nodes } from '../internal/own-content';
import type { NumberFieldDecrementProps } from './number-field.types';
import { useNumberFieldStepper } from './use-number-field-stepper';

defineOptions({ name: 'CckNumberFieldDecrement', inheritAttrs: false });

const props = withDefaults(defineProps<NumberFieldDecrementProps>(), {
  disabled: undefined,
  as: 'button',
  asChild: false,
});
defineSlots<{
  /**
   * The icon or text of the button. When not set, the icon the theme names in `components.number-field.icons` shows,
   * else the default `minus`.
   *
   * @example
   * <NumberFieldDecrement>Less</NumberFieldDecrement>
   *
   * @cckSemantic number-field.default
   */
  default?(): unknown;
}>();

const { bound, priorityAttrs, content, slotContent } = useNumberFieldStepper(
  'decrement',
  'NumberFieldDecrement',
  props,
);
</script>

<template>
  <Primitive
    ref="root"
    v-bind="bound()"
    :as="as"
    :as-child="asChild || as === 'template'"
    :priority-attrs="priorityAttrs()"
    :as-child-content="content"
  >
    <slot v-if="asChild || as === 'template'" />
    <Nodes v-else :nodes="slotContent()" />
  </Primitive>
</template>
