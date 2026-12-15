<script setup lang="ts">
import { TableRoot as BaseTableRoot, type TableRootEmits, type TableSort } from '@cocokits/vue/table';
import { provideThemeOptions } from '@cocokits/vue-core';
import { forwardModels } from './forward-models';
import type { TableRootProps } from './table.types';

defineOptions({ name: 'TableRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<TableRootProps>(), {
  sort: undefined,
  sortModifiers: undefined,
  defaultSort: undefined,
  sortStart: undefined,
  sortDisableClear: undefined,
  expandedKeys: undefined,
  expandedKeysModifiers: undefined,
  defaultExpandedKeys: undefined,
  expandMode: undefined,
  rowConfig: undefined,
  labels: undefined,
  size: undefined,
  gridLines: undefined,
  hoverEffect: undefined,
  striped: undefined,
  stickyHeader: undefined,
  stickyFooter: undefined,
  stickyFirstColumn: undefined,
  stickyLastColumn: undefined,
});
const emit = defineEmits<TableRootEmits>();

defineSlots<{
  /** The parts of the table: a `TableCaption`, a `TableHeader`, one or more `TableBody` and a `TableFooter`. When not set, the table is empty. */
  default?(): unknown;
}>();

// The base root decides between controlled, local state and the `default*` values: it gets the models only as the consumer wrote them.
const models = forwardModels(props, {
  sort: (value: TableSort | null) => {
    emit('update:sort', value);
  },
  expandedKeys: (value: readonly string[]) => {
    emit('update:expandedKeys', value);
  },
});

provideThemeOptions('table', () => ({
  size: props.size,
  gridLines: props.gridLines,
  hoverEffect: props.hoverEffect,
  striped: props.striped,
  stickyHeader: props.stickyHeader,
  stickyFooter: props.stickyFooter,
  stickyFirstColumn: props.stickyFirstColumn,
  stickyLastColumn: props.stickyLastColumn,
}));
</script>

<template>
  <BaseTableRoot
    v-bind="models()"
    :default-sort="defaultSort"
    :sort-start="sortStart"
    :sort-disable-clear="sortDisableClear"
    :default-expanded-keys="defaultExpandedKeys"
    :expand-mode="expandMode"
    :row-config="rowConfig"
    :labels="labels"
  >
    <slot />
  </BaseTableRoot>
</template>
