<script setup lang="ts">
import {
  computed,
  inject,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  useAttrs,
  useTemplateRef,
  type ComponentPublicInstance,
} from 'vue';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import { AUTOCOMPLETE_ITEM_KEY, useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteItemTextProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteItemText', inheritAttrs: false });

withDefaults(defineProps<AutocompleteItemTextProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The text of the option. The filter matches it, unless the option has a `textValue`. When not set, the option shows no text.
   *
   * @example
   * <AutocompleteItemText>Apple</AutocompleteItemText>
   */
  default?(): unknown;
}>();

const ctx = useAutocompleteContext<unknown>('AutocompleteItemText');
const item = inject(AUTOCOMPLETE_ITEM_KEY, undefined);
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
const root = useTemplateRef<ComponentPublicInstance>('root');
const bound = computed(() => mergeProps(themeAttrs.value.optionContent, attrs, { ...ctx.parts.value.optionContent }));

// The option reads the text of this element when the filter needs it.
onMounted(() => {
  item?.setTextElement(rootElementOf(root.value) as HTMLElement | null);
});
onUpdated(() => {
  item?.textChanged();
});
onBeforeUnmount(() => {
  item?.setTextElement(null);
});
</script>

<template>
  <Primitive ref="root" v-bind="bound" :as="as" :as-child="asChild">
    <slot />
  </Primitive>
</template>
