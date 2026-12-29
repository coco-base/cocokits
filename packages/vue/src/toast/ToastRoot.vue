<script setup lang="ts">
import { computed, mergeProps, onBeforeUnmount, onMounted, provide, shallowRef, useAttrs } from 'vue';
import { getToastProps, toastAnatomy } from '@cocokits/machines/toast';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { withoutAuthorIds } from '../internal/author-ids';
import { toVueListeners } from '../internal/listeners';
import { rootElementOf } from '../internal/root-element';
import { TOAST_ROOT_KEY, useToastContext, useViewportContext } from './toast.context';
import type { ToastRootProps } from './toast.types';

defineOptions({ name: 'CckToastRoot', inheritAttrs: false });

const props = withDefaults(defineProps<ToastRootProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The parts of the toast: `ToastTitle`, `ToastDescription`, `ToastAction` and `ToastClose`, or your own content.
   * When not set, the root is empty.
   *
   * @example
   * <ToastRoot :toast="toast">
   *   <ToastTitle />
   *   <ToastDescription />
   *   <ToastClose />
   * </ToastRoot>
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  default?(): unknown;
}>();

const ctx = useToastContext('<ToastRoot>');
const viewport = useViewportContext('<ToastRoot>');
const themeAttrs = useThemeAttrs(toastAnatomy);
const attrs = useAttrs();
const titles = shallowRef(0);
const descriptions = shallowRef(0);
const toast = computed(() => props.toast);
const parts = computed(() =>
  getToastProps(
    {
      toast: props.toast,
      hotkey: viewport.hotkey.value,
      labels: viewport.labels.value,
      hasTitle: titles.value > 0,
      hasDescription: descriptions.value > 0,
    },
    (event) => {
      ctx.store.send(props.toast.id, event);
    },
  ),
);
provide(TOAST_ROOT_KEY, { toast, parts, titles, descriptions });

// `inert` is a boolean attribute: an empty value turns it on.
const bound = computed(() => {
  const { inert, ...machine } = parts.value.root;
  return mergeProps(themeAttrs.value.root, attrs, {
    ...toVueListeners(withoutAuthorIds(machine, attrs)),
    inert: inert ? '' : undefined,
  });
});

// The store reads the element for the exit animation, the announcement and the focus rule.
const element = shallowRef<HTMLElement | null>(null);
const follow = (instance: unknown): void => {
  element.value = rootElementOf(instance as Parameters<typeof rootElementOf>[0]) as HTMLElement | null;
};
let registered: string | undefined;
onMounted(() => {
  if (!element.value) return;
  registered = props.toast.id;
  ctx.elements.set(registered, element.value);
});
onBeforeUnmount(() => {
  if (registered !== undefined && ctx.elements.get(registered) === element.value) ctx.elements.delete(registered);
});
</script>

<template>
  <Primitive :ref="follow" v-bind="bound" :as="as" :as-child="asChild">
    <slot />
  </Primitive>
</template>
