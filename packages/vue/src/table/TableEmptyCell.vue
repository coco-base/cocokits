<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableEmptyCell', inheritAttrs: false });

defineSlots<{
  /**
   * The message of the empty table: text, a Skeleton or an error with a Retry button. When not set, the cell is empty.
   *
   * @example
   * <TableEmptyCell colspan="3">No orders</TableEmptyCell>
   *
   * @cckSemantic table.emptyCell.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.emptyCell, attrs, { ...getTablePartProps('emptyCell') }));
</script>

<template>
  <td v-bind="bound"><slot /></td>
</template>
