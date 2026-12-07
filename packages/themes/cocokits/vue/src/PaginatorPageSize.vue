<script setup lang="ts">
import { inject } from 'vue';
import { PaginatorPageSize as BasePaginatorPageSize } from '@cocokits/vue/paginator';
import { provideThemeOptions } from '@cocokits/vue-core';
import { paginatorThemeKey } from './theme-keys';
import type { PaginatorPageSizeProps } from './paginator.types';

defineOptions({ name: 'PaginatorPageSize' });

// `undefined` lets the base decide each default.
withDefaults(defineProps<PaginatorPageSizeProps>(), { as: undefined, asChild: undefined });

defineSlots<{
  /** The element to put the Select in, when you use `asChild`. When not set, the part renders its own element. */
  default?(): unknown;
}>();

// The Select inside takes the size of the root. The part has no option of its own: it renders no theme attribute.
const root = inject(paginatorThemeKey, null);
provideThemeOptions('select', () => ({ size: root?.().selectSize }));
</script>

<template>
  <BasePaginatorPageSize :as="as" :as-child="asChild">
    <slot />
  </BasePaginatorPageSize>
</template>
