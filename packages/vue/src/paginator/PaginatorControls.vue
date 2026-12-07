<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { paginatorAnatomy } from '@cocokits/machines/paginator';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { usePaginatorContext } from './paginator.context';
import type { PaginatorControlsProps } from './paginator.types';

defineOptions({ name: 'CckPaginatorControls', inheritAttrs: false });

withDefaults(defineProps<PaginatorControlsProps>(), { as: 'nav', asChild: false });
defineSlots<{
  /**
   * The controls and the list: `PaginatorFirst`, `PaginatorPrevious`, `PaginatorList`, `PaginatorNext` and
   * `PaginatorLast`, in the order you want. When not set, the nav is empty.
   *
   * @example
   * <PaginatorControls>
   *   <PaginatorPrevious />
   *   <PaginatorList />
   *   <PaginatorNext />
   * </PaginatorControls>
   *
   * @cckSemantic paginator.default
   */
  default?(): unknown;
}>();

const { view } = usePaginatorContext('PaginatorControls');
const themeAttrs = useThemeAttrs(paginatorAnatomy);
const attrs = useAttrs();
const text = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);
// The author's `aria-label` and `aria-labelledby` name the nav; without them the name is `labels.controls`.
const bound = computed(() =>
  mergeProps(themeAttrs.value.controls, attrs, {
    ...view.value.parts.controls({
      'aria-label': text(attrs['aria-label']),
      'aria-labelledby': text(attrs['aria-labelledby']),
    }),
  }),
);
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild">
    <slot />
  </Primitive>
</template>
