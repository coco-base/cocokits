<script setup lang="ts">
import { computed, h, inject, mergeProps, useAttrs, useSlots, type VNode } from 'vue';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes, partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { AUTOCOMPLETE_ITEM_KEY, useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteItemIndicatorProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteItemIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<AutocompleteItemIndicatorProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * A mark to draw in place of the mark of the part. When not set, the part shows the icon its theme names, else the default `check`.
   *
   * @example
   * <AutocompleteItemIndicator><SvgIcon icon-name="check" /></AutocompleteItemIndicator>
   */
  default?(): unknown;
}>();

const ctx = useAutocompleteContext<unknown>('AutocompleteItemIndicator');
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
const item = inject(AUTOCOMPLETE_ITEM_KEY, undefined);
const slots = useSlots();
const iconName = usePartIcon(autocompleteAnatomy.block, 'optionIndicator');
const merges = computed(() => props.asChild || props.as === 'template');
const content = (own: VNode[] | undefined): VNode[] =>
  partIconNodes(own, item?.selected.value ? h(SvgIcon, { iconName: iconName.value }) : undefined);
const bound = computed(() =>
  mergeProps(themeAttrs.value.optionIndicator, attrs, { ...ctx.parts.value.optionIndicator }),
);
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :as-child-content="content">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
