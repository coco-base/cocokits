<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableHeaderRow', inheritAttrs: false });

defineSlots<{
  /**
   * The header cells of the row: `TableHeaderCell`. When not set, the row is empty.
   *
   * @example
   * <TableHeaderRow><TableHeaderCell>Name</TableHeaderCell></TableHeaderRow>
   *
   * @cckSemantic table.headerRow.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.headerRow, attrs, { ...getTablePartProps('headerRow') }));
</script>

<template>
  <tr v-bind="bound">
    <slot />
  </tr>
</template>
