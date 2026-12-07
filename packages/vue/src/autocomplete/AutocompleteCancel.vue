<script setup lang="ts">
import { computed, h, mergeProps, useAttrs, useSlots, type ComponentPublicInstance, type VNode } from 'vue';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { buttonPartKind, typedForKind } from '../internal/button-part';
import { toVueListeners } from '../internal/listeners';
import { Nodes, partIconNodes } from '../internal/own-content';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteCancelProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteCancel', inheritAttrs: false });

const props = withDefaults(defineProps<AutocompleteCancelProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The content of the button. When not set, it holds the icon the theme names, else the default `close`.
   *
   * @example
   * <AutocompleteCancel><SvgIcon icon-name="close" /></AutocompleteCancel>
   */
  default?(): unknown;
}>();

const ctx = useAutocompleteContext<unknown>('AutocompleteCancel');
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const iconName = usePartIcon(autocompleteAnatomy.block, 'clear');
const kind = computed(() => buttonPartKind(props.as, props.asChild));
const merges = computed(() => props.asChild || props.as === 'template');
const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, h(SvgIcon, { iconName: iconName.value }));

// The machine's attributes win over the author's; the author's listeners run first.
const bound = computed(() => {
  const { tabIndex, ...machine } = ctx.parts.value.clear;
  return mergeProps(
    themeAttrs.value.clear,
    omit(attrs, 'type', 'tabindex', 'aria-label', 'hidden', 'disabled'),
    typedForKind(kind.value, { ...toVueListeners(machine), tabindex: tabIndex }),
  );
});
// The machine's attributes win over an `asChild` child's own props.
const priorityAttrs = computed(() => Object.keys(omit(ctx.parts.value.clear, 'class', 'onClick', 'onMouseDown')));

function setClear(instance: unknown): void {
  ctx.clearElement.value = rootElementOf(instance as ComponentPublicInstance | null) as HTMLElement | null;
}
</script>

<template>
  <Primitive
    :ref="setClear"
    v-bind="bound"
    :as="as"
    :as-child="merges"
    :as-child-content="content"
    :priority-attrs="priorityAttrs"
  >
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
