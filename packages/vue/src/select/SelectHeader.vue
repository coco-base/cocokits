<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { focusOnPress } from '@cocokits/cdk/focus';
import { selectAnatomy } from '@cocokits/machines/select';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useSelectContext } from './select.context';
import type { SelectHeaderProps } from './select-parts.types';

defineOptions({ name: 'CckSelectHeader', inheritAttrs: false });

withDefaults(defineProps<SelectHeaderProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The search. When not set, the header is empty.
   *
   * @example
   * <SelectHeader><SelectSearch /></SelectHeader>
   */
  default?(): unknown;
}>();

const ctx = useSelectContext<unknown>('SelectHeader');
const themeAttrs = useThemeAttrs(selectAnatomy);
const attrs = useAttrs();
// A press on a control of the part gives it the focus, in every browser. A press beside it keeps the focus.
const bound = computed(() =>
  mergeProps(themeAttrs.value.header, attrs, {
    ...ctx.parts.value.header,
    onMousedown: (event: MouseEvent) => {
      event.stopPropagation();
      if (ctx.contentElement.value) focusOnPress(event, ctx.contentElement.value);
    },
  }),
);
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :hidden="ctx.filter.value ? undefined : true">
    <slot v-if="ctx.filter.value" />
  </Primitive>
</template>
