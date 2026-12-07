<script setup lang="ts">
import { computed, mergeProps, onBeforeUnmount, onMounted, useAttrs } from 'vue';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteEmptyProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteEmpty', inheritAttrs: false });

withDefaults(defineProps<AutocompleteEmptyProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The text. It shows only while no option matches. When not set, the part is empty.
   *
   * @example
   * <AutocompleteEmpty>No fruit found</AutocompleteEmpty>
   */
  default?(): unknown;
}>();

const ctx = useAutocompleteContext<unknown>('AutocompleteEmpty');
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
// The list stays visible while no option matches, because it holds this part.
let release: (() => void) | undefined;
onMounted(() => {
  release = ctx.registerEmpty();
});
onBeforeUnmount(() => {
  release?.();
});
// Its text shows while no option matches; the live region exists while the list is open, so the text is inserted then.
const shown = computed(() => ctx.parts.value.content['data-empty'] !== undefined);
const bound = computed(() => mergeProps(themeAttrs.value.empty, attrs, { ...ctx.parts.value.empty }));
const priorityAttrs = ['role'];
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot v-if="shown" />
  </Primitive>
</template>
