<script setup lang="ts">
import { computed, mergeProps, onMounted, provide, useAttrs, useId, useTemplateRef } from 'vue';
import {
  getTablePartProps,
  tableAnatomy,
  tableMessages,
  transitionTable,
  type TableEvent,
  type TableState,
} from '@cocokits/machines/table';
import { isDevelopment, useThemeAttrs } from '@cocokits/vue-core';
import { useDefaultModel } from '../internal/use-default-model';
import { useTableConfig } from './table.config';
import { TABLE_KEY } from './table.context';
import type { TableRootEmits, TableRootProps } from './table.types';

defineOptions({ name: 'CckTableRoot', inheritAttrs: false });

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
});
defineEmits<TableRootEmits>();
defineSlots<{
  /**
   * The parts of the table: a `TableCaption`, a `TableHeader`, one or more `TableBody` and a `TableFooter`. When not
   * set, the table is empty.
   *
   * @example
   * <TableRoot aria-label="Orders"><TableHeader>...</TableHeader><TableBody>...</TableBody></TableRoot>
   *
   * @cckSemantic table.default
   * @cckParity The content of the part.
   */
  default?(): unknown;
}>();

const id = useId();
const themeAttrs = useThemeAttrs(tableAnatomy);
const attrs = useAttrs();
const config = useTableConfig(() => ({
  sortStart: props.sortStart,
  sortDisableClear: props.sortDisableClear,
  labels: props.labels,
  rowConfig: props.rowConfig,
}));
const sortModel = useDefaultModel<TableRootProps, 'sort'>(props, 'sort', props.defaultSort);
const keysModel = useDefaultModel<TableRootProps, 'expandedKeys'>(props, 'expandedKeys', props.defaultExpandedKeys);

const state = computed<TableState>(() => ({
  id,
  sort: sortModel.value ?? null,
  expandedKeys: keysModel.value ?? [],
  expandMode: props.expandMode,
  sortStart: config.value.sortStart,
  sortDisableClear: config.value.sortDisableClear,
  labels: config.value.labels,
  rowConfig: config.value.rowConfig,
}));

function send(event: TableEvent): void {
  const result = transitionTable(state.value, event);
  // A write emits `update:*`; the parent decides whether the table follows.
  if (result.sort !== undefined) sortModel.value = result.sort;
  if (result.expandedKeys !== undefined) keysModel.value = result.expandedKeys;
}
provide(TABLE_KEY, { state, send });

// Development only, once after mount: the table needs a caption, an `aria-label` or an `aria-labelledby`.
const element = useTemplateRef<HTMLTableElement>('root');
onMounted(() => {
  const table = element.value;
  if (!isDevelopment() || table === null) return;
  const named =
    Array.from(table.children).some((child) => child.localName === 'caption') ||
    table.hasAttribute('aria-label') ||
    table.hasAttribute('aria-labelledby');
  if (!named) console.warn(tableMessages.tableWithoutName);
});

const bound = computed(() => mergeProps(themeAttrs.value.root, attrs, { ...getTablePartProps('root') }));
</script>

<template>
  <table ref="root" v-bind="bound">
    <slot />
  </table>
</template>
