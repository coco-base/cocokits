<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableEmptyRow', inheritAttrs: false });

defineSlots<{
  /**
   * The `TableEmptyCell` of the row. When not set, the row is empty.
   *
   * @example
   * <TableEmptyRow><TableEmptyCell colspan="3">No orders</TableEmptyCell></TableEmptyRow>
   *
   * @cckSemantic table.emptyRow.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.emptyRow, attrs, { ...getTablePartProps('emptyRow') }));
</script>

<template>
  <tr v-bind="bound">
    <slot />
  </tr>
</template>
