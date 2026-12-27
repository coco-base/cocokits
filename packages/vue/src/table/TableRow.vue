<script setup lang="ts">
import { computed, mergeProps, provide, useAttrs } from 'vue';
import { getTableRowProps, resolveTableRow, tableAnatomy, type TableRowInput } from '@cocokits/machines/table';
import { useItemThemeAttrs } from '@cocokits/vue-core';
import { TABLE_ROW_KEY, useTableContext } from './table.context';
import type { TableRowProps } from './table.types';

defineOptions({ name: 'CckTableRow', inheritAttrs: false });

const props = withDefaults(defineProps<TableRowProps>(), {
  value: undefined,
  selected: false,
  disabled: undefined,
  index: undefined,
});
defineSlots<{
  /**
   * The cells of the row. When not set, the row is empty.
   *
   * @example
   * <TableRow value="a"><TableCell>$20</TableCell></TableRow>
   *
   * @cckSemantic table.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const ctx = useTableContext('TableRow');
const itemThemeAttrs = useItemThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const row = computed<TableRowInput>(() => ({
  value: props.value,
  selected: props.selected,
  disabled: props.disabled,
  index: props.index,
}));
provide(TABLE_ROW_KEY, { row });
// The state markers come last, so a consumer value never replaces them.
const bound = computed(() => {
  const machine = getTableRowProps(ctx.state.value, row.value);
  return mergeProps(itemThemeAttrs('row', { color: resolveTableRow(ctx.state.value, row.value).tone }), attrs, {
    ...machine,
    // The author's own description wins over the one of `rowConfig`.
    'aria-description': attrs['aria-description'] ?? machine['aria-description'],
  });
});
</script>

<template>
  <tr v-bind="bound">
    <slot />
  </tr>
</template>
