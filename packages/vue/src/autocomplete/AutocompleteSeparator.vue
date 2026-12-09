<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteSeparatorProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteSeparator', inheritAttrs: false });

withDefaults(defineProps<AutocompleteSeparatorProps>(), { as: 'div', asChild: false });

const ctx = useAutocompleteContext<unknown>('AutocompleteSeparator');
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.separator, attrs, { ...ctx.parts.value.separator }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" />
</template>
