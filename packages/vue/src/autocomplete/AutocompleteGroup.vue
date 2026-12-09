<script setup lang="ts">
import { computed, mergeProps, provide, useAttrs, useId } from 'vue';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { omit } from '../internal/record';
import { AUTOCOMPLETE_GROUP_KEY, useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteGroupProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteGroup', inheritAttrs: false });

const props = withDefaults(defineProps<AutocompleteGroupProps>(), { disabled: false, as: 'div', asChild: false });
defineSlots<{
  /**
   * An `AutocompleteLabel` and the options of the group. When not set, the group is empty.
   *
   * @example
   * <AutocompleteGroup>
   *   <AutocompleteLabel>Citrus</AutocompleteLabel>
   *   <AutocompleteItem value="Lemon"><AutocompleteItemText>Lemon</AutocompleteItemText></AutocompleteItem>
   * </AutocompleteGroup>
   */
  default?(): unknown;
}>();

const ctx = useAutocompleteContext<unknown>('AutocompleteGroup');
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
const key = useId();
const disabled = computed(() => props.disabled);
// The group hides while the text matches none of its options.
const machine = computed(() =>
  ctx.parts.value.optionGroup({ key, disabled: disabled.value, itemKeys: ctx.groupItemKeys(key) }),
);
provide(AUTOCOMPLETE_GROUP_KEY, { key, disabled });

// The machine's attributes are reserved: they replace the same attribute of the author.
const bound = computed(() =>
  mergeProps(
    themeAttrs.value.optionGroup,
    omit(attrs, 'role', 'aria-labelledby', 'aria-disabled', 'data-disabled'),
    omit(machine.value, 'class'),
    { class: [machine.value.class, attrs.class] },
  ),
);
// The machine's attributes win over an `asChild` child's own props.
const priorityAttrs = computed(() => Object.keys(omit(machine.value, 'class')));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot />
  </Primitive>
</template>
