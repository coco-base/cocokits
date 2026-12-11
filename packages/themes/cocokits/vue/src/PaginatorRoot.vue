<script setup lang="ts">
import { provide } from 'vue';
import { PaginatorRoot as BasePaginatorRoot, type PaginatorRootEmits } from '@cocokits/vue/paginator';
import { provideThemeOptions, useThemeAttrs } from '@cocokits/vue-core';
import { forwardModels } from './forward-models';
import { paginatorThemeKey } from './theme-keys';
import type { PaginatorRootProps, PaginatorSize } from './paginator.types';

defineOptions({ name: 'PaginatorRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<PaginatorRootProps>(), {
  pageIndex: undefined,
  defaultPageIndex: undefined,
  pageSize: undefined,
  defaultPageSize: undefined,
  length: undefined,
  pageSizeOptions: undefined,
  siblingCount: undefined,
  showEdges: undefined,
  disabled: undefined,
  labels: undefined,
  as: undefined,
  asChild: undefined,
  size: undefined,
});
const emit = defineEmits<PaginatorRootEmits>();

defineSlots<{
  /** The parts of the paginator, in the order you want them. When not set, the root is empty. */
  default?(): unknown;
}>();

// The base decides between controlled, local state and the start value: it gets the models only as the consumer wrote them.
const models = forwardModels(props, {
  pageIndex: (value: number) => {
    emit('update:pageIndex', value);
  },
  pageSize: (value: number) => {
    emit('update:pageSize', value);
  },
});

// The size the paginator has without its own prop (override, then default): read above the option this root provides.
const fallback = useThemeAttrs({ block: 'paginator', parts: { root: {} } });
provideThemeOptions('paginator', () => ({ size: props.size }));
// The page-size part gives it to the Select; `null` (no attribute) stays `null`.
provide(paginatorThemeKey, () => ({
  selectSize:
    props.size === undefined ? ((fallback.value.root['data-size'] as PaginatorSize | undefined) ?? null) : props.size,
}));
</script>

<template>
  <BasePaginatorRoot
    v-bind="models()"
    :default-page-index="defaultPageIndex"
    :default-page-size="defaultPageSize"
    :length="length"
    :page-size-options="pageSizeOptions"
    :sibling-count="siblingCount"
    :show-edges="showEdges"
    :disabled="disabled"
    :labels="labels"
    :as="as"
    :as-child="asChild"
  >
    <slot />
  </BasePaginatorRoot>
</template>
