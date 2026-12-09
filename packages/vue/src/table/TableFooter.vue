<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableFooter', inheritAttrs: false });

defineSlots<{
  /**
   * The footer rows: one or more `TableFooterRow`. When not set, the footer is empty.
   *
   * @example
   * <TableFooter><TableFooterRow>...</TableFooterRow></TableFooter>
   *
   * @cckSemantic table.footer.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.footer, attrs, { ...getTablePartProps('footer') }));
</script>

<template>
  <tfoot v-bind="bound">
    <slot />
  </tfoot>
</template>
