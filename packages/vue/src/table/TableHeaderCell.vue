<script setup lang="ts">
import { computed, mergeProps, provide, useAttrs } from 'vue';
import { getTableHeaderCellProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';
import { TABLE_HEADER_CELL_KEY, useTableContext } from './table.context';
import type { TableHeaderCellProps } from './table.types';

defineOptions({ name: 'CckTableHeaderCell', inheritAttrs: false });

const props = withDefaults(defineProps<TableHeaderCellProps>(), { column: undefined, scope: undefined });
defineSlots<{
  /**
   * The text of the header, or a `TableSortTrigger` that holds it. When not set, the cell is empty.
   *
   * @example
   * <TableHeaderCell column="total"><TableSortTrigger>Total</TableSortTrigger></TableHeaderCell>
   *
   * @cckSemantic table.headerCell.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const ctx = useTableContext('TableHeaderCell');
const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
provide(TABLE_HEADER_CELL_KEY, { column: computed(() => props.column) });
// The state markers come last, so a consumer value never replaces them.
const bound = computed(() =>
  mergeProps(themeAttrs.value.headerCell, attrs, {
    ...getTableHeaderCellProps(ctx.state.value, props.column, props.scope),
  }),
);
</script>

<template>
  <th v-bind="bound"><slot /></th>
</template>
