<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTableDetailRowProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';
import { useTableContext } from './table.context';
import type { TableDetailRowProps } from './table.types';

defineOptions({ name: 'CckTableDetailRow', inheritAttrs: false });

const props = defineProps<TableDetailRowProps>();
defineSlots<{
  /**
   * The detail cell of the row. When not set, the row is empty.
   *
   * @example
   * <TableDetailRow value="a"><TableDetailCell colspan="3">Items</TableDetailCell></TableDetailRow>
   *
   * @cckSemantic table.detailRow.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const ctx = useTableContext('TableDetailRow');
const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() =>
  mergeProps(themeAttrs.value.detailRow, attrs, { ...getTableDetailRowProps(ctx.state.value, props.value) }),
);
</script>

<template>
  <tr v-bind="bound">
    <slot />
  </tr>
</template>
