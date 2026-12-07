<script setup lang="ts">
import { computed, inject, mergeProps, useAttrs } from 'vue';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { AUTOCOMPLETE_GROUP_KEY, useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteLabelProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteLabel', inheritAttrs: false });

withDefaults(defineProps<AutocompleteLabelProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The name of the group, as text or markup. It must not be interactive. When not set, the group has no name.
   *
   * @example
   * <AutocompleteLabel>Citrus</AutocompleteLabel>
   * @cckSemantic autocomplete.label
   */
  default?(): unknown;
}>();

const ctx = useAutocompleteContext<unknown>('AutocompleteLabel');
const group = inject(AUTOCOMPLETE_GROUP_KEY, undefined);
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
// Inside a group the label is its name; the group refers to the id.
const bound = computed(() => {
  const machine = ctx.parts.value.optionGroupLabel({
    key: group?.key ?? '',
    disabled: group?.disabled.value === true,
  });
  return mergeProps(themeAttrs.value.optionGroupLabel, attrs, group ? { ...machine } : { class: machine.class });
});
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild">
    <slot />
  </Primitive>
</template>
