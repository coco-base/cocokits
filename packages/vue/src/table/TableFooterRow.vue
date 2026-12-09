<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableFooterRow', inheritAttrs: false });

defineSlots<{
  /**
   * The footer cells of the row: `TableFooterCell`. When not set, the row is empty.
   *
   * @example
   * <TableFooterRow><TableFooterCell>Sum</TableFooterCell></TableFooterRow>
   *
   * @cckSemantic table.footerRow.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.footerRow, attrs, { ...getTablePartProps('footerRow') }));
</script>

<template>
  <tr v-bind="bound">
    <slot />
  </tr>
</template>
