<script setup lang="ts">
import { TableRow as BaseTableRow } from '@cocokits/vue/table';
import { provideThemeOptions } from '@cocokits/vue-core';
import type { TableRowProps } from './table.types';

defineOptions({ name: 'TableRow' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<TableRowProps>(), {
  value: undefined,
  index: undefined,
  selected: undefined,
  disabled: undefined,
  color: undefined,
});

defineSlots<{
  /** The cells of the row. When not set, the row is empty. */
  default?(): unknown;
}>();

provideThemeOptions('table', () => ({ color: props.color }));
</script>

<template>
  <BaseTableRow :value="value" :index="index" :selected="selected" :disabled="disabled">
    <slot />
  </BaseTableRow>
</template>
