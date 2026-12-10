<script setup lang="ts">
import {
  computed,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  useAttrs,
  useTemplateRef,
  type ComponentPublicInstance,
} from 'vue';
import { collapsibleAnatomy, getCollapsibleProps } from '@cocokits/machines/collapsible';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { buttonPartKind, typedForKind } from '../internal/button-part';
import { toVueListeners } from '../internal/listeners';
import { rootElementOf } from '../internal/root-element';
import { useCollapsibleContext } from './collapsible.context';
import type { CollapsibleTriggerProps } from './collapsible.types';

defineOptions({ name: 'CckCollapsibleTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<CollapsibleTriggerProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The content of the trigger: text, icons and a `CollapsibleIndicator`. An icon-only trigger needs `aria-label`.
   * When not set, the trigger is empty and needs `aria-label`.
   *
   * @example
   * <CollapsibleTrigger>Details<CollapsibleIndicator /></CollapsibleTrigger>
   */
  default?(): unknown;
}>();

const ctx = useCollapsibleContext('CollapsibleTrigger');
const themeAttrs = useThemeAttrs(collapsibleAnatomy);
const attrs = useAttrs();
const kind = computed(() => buttonPartKind(props.as, props.asChild));
// The machine props differ for a trigger that is not a native button: role, tab stop, keys and `aria-disabled`.
const machine = computed(() => {
  const trigger = getCollapsibleProps(
    { ...ctx.state.value, nativeButton: kind.value !== 'non-native' },
    ctx.dispatch,
  ).trigger;
  const props = toVueListeners(typedForKind(kind.value, trigger));
  // A disabled one also leaves the Tab sequence.
  return kind.value === 'non-native' && trigger['aria-disabled'] === 'true' ? { ...props, tabindex: -1 } : props;
});
// A consumer listener runs first (`mergeProps` chains it before ours); the machine skips a vetoed click.
const bound = computed(() => mergeProps(themeAttrs.value.trigger, attrs, { ...machine.value }));
// The state markers win over an `asChild` child's own props.
const priorityAttrs = ['aria-expanded', 'aria-controls', 'aria-disabled', 'data-state', 'data-disabled'];

const root = useTemplateRef<ComponentPublicInstance>('root');
let element: HTMLElement | null = null;
const unregister = ctx.registerTrigger(() => element);
const sync = (): void => {
  element = rootElementOf(root.value) as HTMLElement | null;
};
onMounted(sync);
onUpdated(sync);
onBeforeUnmount(() => {
  element = null;
  unregister();
});
</script>

<template>
  <Primitive ref="root" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot />
  </Primitive>
</template>
