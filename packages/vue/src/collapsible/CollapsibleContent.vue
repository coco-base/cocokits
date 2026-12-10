<script setup lang="ts">
import {
  computed,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  useAttrs,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
} from 'vue';
import { writeContentSize } from '@cocokits/cdk/content-size';
import { collapsibleAnatomy, collapsibleContentSizeVariables } from '@cocokits/machines/collapsible';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { rootElementOf } from '../internal/root-element';
import { useCollapsibleContext } from './collapsible.context';
import type { CollapsibleContentProps } from './collapsible.types';

defineOptions({ name: 'CckCollapsibleContent', inheritAttrs: false });

const props = withDefaults(defineProps<CollapsibleContentProps>(), { forceMount: false, as: 'div', asChild: false });
defineSlots<{
  /**
   * The block that is shown and hidden. When not set, the content is empty.
   *
   * @example
   * <CollapsibleContent>Orders leave in two days.</CollapsibleContent>
   */
  default?(): unknown;
}>();

const ctx = useCollapsibleContext('CollapsibleContent');
const themeAttrs = useThemeAttrs(collapsibleAnatomy);
const attrs = useAttrs();
const bound = computed(() => mergeProps(themeAttrs.value.content, attrs, { ...ctx.parts.value.content }));
// The children go while the content is hidden, unless the author keeps them.
const renderChildren = computed(() => props.forceMount || ctx.shown.value);
const priorityAttrs = ['id', 'hidden', 'data-state', 'data-disabled'];

const root = useTemplateRef<ComponentPublicInstance>('root');
const sync = (): void => {
  ctx.content.value = rootElementOf(root.value) as HTMLElement | null;
};

onMounted(() => {
  sync();
  // Content that is open at first render shows at full height: no size is written and nothing animates.
  if (ctx.open.value) ctx.presence.setOpen(true);
});
onUpdated(sync);
onBeforeUnmount(() => {
  ctx.content.value = null;
});

// After the render of the changed state: opening has rendered the content, closing still shows it. The size is written
// then, and the exit waits for the animation that the closed state started.
watch(
  ctx.open,
  (open) => {
    const element = ctx.content.value;
    if (element) writeContentSize(element, collapsibleContentSizeVariables);
    ctx.presence.setOpen(open);
  },
  { flush: 'post' },
);
</script>

<template>
  <Primitive v-bind="bound" ref="root" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot v-if="renderChildren || asChild" />
  </Primitive>
</template>
