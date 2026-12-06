<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteOptionLeadingProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteOptionLeading', inheritAttrs: false });

withDefaults(defineProps<AutocompleteOptionLeadingProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The icon or picture. When not set, the part is empty.
   *
   * @example
   * <AutocompleteOptionLeading><SvgIcon icon-name="house" /></AutocompleteOptionLeading>
   */
  default?(): unknown;
}>();

const ctx = useAutocompleteContext<unknown>('AutocompleteOptionLeading');
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.optionLeading, attrs, { ...ctx.parts.value.optionLeading }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild">
    <slot />
  </Primitive>
</template>
