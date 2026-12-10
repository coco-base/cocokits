<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import type { TableContainerProps } from './table.types';

defineOptions({ name: 'CckTableContainer', inheritAttrs: false });

withDefaults(defineProps<TableContainerProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The table inside the box: a `TableRoot`. When not set, the box is empty.
   *
   * @example
   * <TableContainer><TableRoot aria-label="Orders">...</TableRoot></TableContainer>
   *
   * @cckSemantic table.container.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.container, attrs, { ...getTablePartProps('container') }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild">
    <slot />
  </Primitive>
</template>
