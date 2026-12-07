<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { paginatorAnatomy } from '@cocokits/machines/paginator';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { usePaginatorContext } from './paginator.context';
import PaginatorEllipsis from './PaginatorEllipsis.vue';
import PaginatorItem from './PaginatorItem.vue';
import type { PaginatorListProps, PaginatorListSlotProps } from './paginator.types';

defineOptions({ name: 'CckPaginatorList', inheritAttrs: false });

withDefaults(defineProps<PaginatorListProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * What the list holds, given the `items` to draw (pages and ellipses). When not set, the list draws the page items
   * and the ellipses.
   *
   * @example
   * <PaginatorList #default="{ items }">
   *   <template v-for="(item, index) in items" :key="index">
   *     <PaginatorItem v-if="item.type === 'page'" :page-index="item.pageIndex" />
   *     <PaginatorEllipsis v-else />
   *   </template>
   * </PaginatorList>
   *
   * @cckSemantic paginator.default
   */
  default?(props: PaginatorListSlotProps): unknown;
}>();

const { view } = usePaginatorContext('PaginatorList');
const themeAttrs = useThemeAttrs(paginatorAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.list, attrs, { ...view.value.parts.list }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild">
    <slot :items="view.items">
      <template v-for="(item, position) in view.items" :key="item.type === 'page' ? item.pageIndex : `e${position}`">
        <PaginatorItem v-if="item.type === 'page'" :page-index="item.pageIndex" />
        <PaginatorEllipsis v-else />
      </template>
    </slot>
  </Primitive>
</template>
