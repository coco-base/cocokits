<script setup lang="ts">
import { computed, inject, mergeProps, onBeforeUnmount, onMounted, useAttrs } from 'vue';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { AUTOCOMPLETE_ITEM_KEY, useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteOptionDescriptionProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteOptionDescription', inheritAttrs: false });

withDefaults(defineProps<AutocompleteOptionDescriptionProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The text. When not set, the part is empty.
   *
   * @example
   * <AutocompleteOptionDescription>Sweet and crisp</AutocompleteOptionDescription>
   */
  default?(): unknown;
}>();

const ctx = useAutocompleteContext<unknown>('AutocompleteOptionDescription');
const item = inject(AUTOCOMPLETE_ITEM_KEY, undefined);
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
const machine = computed(() =>
  ctx.parts.value.optionDescription({ key: item?.key ?? '', value: undefined, id: item?.itemId() }),
);
const bound = computed(() => mergeProps(themeAttrs.value.optionDescription, attrs, { ...machine.value }));
const priorityAttrs = ['id'];

// The option is described by this text while it is mounted.
let release: (() => void) | undefined;
onMounted(() => {
  release = item?.describe();
});
onBeforeUnmount(() => {
  release?.();
});
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot />
  </Primitive>
</template>
