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
import { buttonPartKind, NON_NATIVE_DEFAULTS, nonNativePress, typedForKind } from '../internal/button-part';
import { toVueListeners } from '../internal/listeners';
import { omit } from '../internal/record';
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
// The machine props differ for a trigger that is not a native button: `aria-disabled` and, when disabled, -1.
const machine = computed(() => {
  const trigger = getCollapsibleProps(
    { ...ctx.state.value, nativeButton: kind.value !== 'non-native' },
    ctx.dispatch,
  ).trigger;
  const listeners = toVueListeners(typedForKind(kind.value, trigger));
  // An unset `tabindex` would erase the author's one and the default of a non-native trigger.
  return trigger.tabindex === undefined ? omit(listeners, 'tabindex') : listeners;
});
// Another element gets the button role, a tab stop and the keys. A consumer listener runs first (`mergeProps` chains
// it before ours); the machine skips a vetoed click.
const bound = computed(() =>
  mergeProps(
    themeAttrs.value.trigger,
    kind.value === 'non-native' ? NON_NATIVE_DEFAULTS : {},
    attrs,
    { ...machine.value },
    kind.value === 'non-native' ? nonNativePress() : {},
  ),
);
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
