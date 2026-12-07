<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableFooterCell', inheritAttrs: false });

defineSlots<{
  /**
   * The content of the cell. When not set, the cell is empty.
   *
   * @example
   * <TableFooterCell colspan="3">Sum</TableFooterCell>
   *
   * @cckSemantic table.footerCell.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.footerCell, attrs, { ...getTablePartProps('footerCell') }));
</script>

<template>
  <td v-bind="bound"><slot /></td>
</template>
