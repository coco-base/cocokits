<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableCaption', inheritAttrs: false });

defineSlots<{
  /**
   * The name of the table, as text. When not set, the caption is empty.
   *
   * @example
   * <TableCaption>Orders</TableCaption>
   *
   * @cckSemantic table.caption.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.caption, attrs, { ...getTablePartProps('caption') }));
</script>

<template>
  <caption v-bind="bound">
    <slot />
  </caption>
</template>
