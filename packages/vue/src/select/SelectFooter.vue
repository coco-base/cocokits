<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { focusOnPress } from '@cocokits/cdk/focus';
import { selectAnatomy } from '@cocokits/machines/select';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useSelectContext } from './select.context';
import type { SelectFooterProps } from './select-parts.types';

defineOptions({ name: 'CckSelectFooter', inheritAttrs: false });

withDefaults(defineProps<SelectFooterProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * Your actions. When not set, the footer is empty.
   *
   * @example
   * <SelectFooter><button type="button">Add a dish</button></SelectFooter>
   */
  default?(): unknown;
}>();

const ctx = useSelectContext<unknown>('SelectFooter');
const themeAttrs = useThemeAttrs(selectAnatomy);
const attrs = useAttrs();
// A press on a control of the part gives it the focus, in every browser. A press beside it keeps the focus.
const bound = computed(() =>
  mergeProps(themeAttrs.value.footer, attrs, {
    ...ctx.parts.value.footer,
    onMousedown: (event: MouseEvent) => {
      event.stopPropagation();
      if (ctx.contentElement.value) focusOnPress(event, ctx.contentElement.value);
    },
  }),
);
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild">
    <slot />
  </Primitive>
</template>
