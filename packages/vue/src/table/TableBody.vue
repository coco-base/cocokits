<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableBody', inheritAttrs: false });

defineSlots<{
  /**
   * The rows of the body: `TableRow`, `TableDetailRow` and `TableEmptyRow`. When not set, the body is empty.
   *
   * @example
   * <TableBody><TableRow>...</TableRow></TableBody>
   *
   * @cckSemantic table.body.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.body, attrs, { ...getTablePartProps('body') }));
</script>

<template>
  <tbody v-bind="bound">
    <slot />
  </tbody>
</template>
