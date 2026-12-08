<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { useThemeAttrs } from '@cocokits/vue-core';

defineOptions({ name: 'CckTableHeader', inheritAttrs: false });

defineSlots<{
  /**
   * The header rows: one or more `TableHeaderRow`. When not set, the header is empty.
   *
   * @example
   * <TableHeader><TableHeaderRow>...</TableHeaderRow></TableHeader>
   *
   * @cckSemantic table.header.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.header, attrs, { ...getTablePartProps('header') }));
</script>

<template>
  <thead v-bind="bound">
    <slot />
  </thead>
</template>
