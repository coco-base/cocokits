<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTableRowHeaderCellProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableRowHeaderCell', inheritAttrs: false });

defineSlots<{
  /**
   * The content that names its row. When not set, the cell is empty.
   *
   * @example
   * <TableRowHeaderCell>Order 1042</TableRowHeaderCell>
   *
   * @cckSemantic table.rowHeaderCell.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.rowHeaderCell, attrs, { ...getTableRowHeaderCellProps() }));
</script>

<template>
  <th v-bind="bound"><slot /></th>
</template>
