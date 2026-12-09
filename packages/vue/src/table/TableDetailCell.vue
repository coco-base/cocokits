<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableDetailCell', inheritAttrs: false });

defineSlots<{
  /**
   * The details of the row. When not set, the cell is empty.
   *
   * @example
   * <TableDetailCell colspan="3">Items</TableDetailCell>
   *
   * @cckSemantic table.detailCell.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.detailCell, attrs, { ...getTablePartProps('detailCell') }));
</script>

<template>
  <td v-bind="bound"><slot /></td>
</template>
