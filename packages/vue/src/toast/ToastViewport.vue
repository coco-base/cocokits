<script setup lang="ts">
import { computed, mergeProps, provide, shallowRef, useAttrs, useSlots, watch } from 'vue';
import {
  getToastProps,
  toastAnatomy,
  toastDefaultHotkey,
  toastLabels,
  type ToastObject,
} from '@cocokits/machines/toast';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { isEmptyContent } from '../internal/own-content';
import { withoutEmptyName } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import ToastAction from './ToastAction.vue';
import ToastClose from './ToastClose.vue';
import ToastDescription from './ToastDescription.vue';
import ToastIcon from './ToastIcon.vue';
import ToastRoot from './ToastRoot.vue';
import ToastTitle from './ToastTitle.vue';
import { TOAST_VIEWPORT_KEY, useToastContext } from './toast.context';
import { useToastConfig } from './toast.config';
import type { ToastViewportProps } from './toast.types';

defineOptions({ name: 'CckToastViewport', inheritAttrs: false });

const props = withDefaults(defineProps<ToastViewportProps>(), {
  as: 'div',
  asChild: false,
  hotkey: undefined,
  labels: undefined,
});
defineSlots<{
  /**
   * The toasts: a `ToastRoot` for each toast of `useToastManager().toasts`. When not set, the viewport draws every
   * toast with an icon, a title, a description, an action and a close button.
   *
   * @example
   * <!-- In the script of a component inside the Provider: const { toasts } = useToastManager(); -->
   * <ToastViewport>
   *   <ToastRoot v-for="toast in toasts" :key="toast.id" :toast="toast">
   *     <ToastIcon />
   *     <ToastTitle />
   *     <ToastDescription />
   *     <ToastClose />
   *   </ToastRoot>
   * </ToastViewport>
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  default?(): unknown;
}>();

const ctx = useToastContext('<ToastViewport>');
const config = useToastConfig(() => ({ hotkey: props.hotkey, labels: props.labels }));
const labels = computed(() => ({ ...toastLabels, ...config.value.labels }));
const hotkey = computed(() => config.value.hotkey ?? toastDefaultHotkey);
provide(TOAST_VIEWPORT_KEY, { labels, hotkey });

const themeAttrs = useThemeAttrs(toastAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const hasContent = (): boolean => !isEmptyContent(slots.default?.());
// The viewport props do not depend on a toast.
const NO_TOAST: ToastObject = { id: '', open: false, limited: false };
const bound = computed(() => {
  const { viewport } = getToastProps({ toast: NO_TOAST, hotkey: hotkey.value, labels: labels.value }, () => undefined);
  // The author's own name wins over `labels.viewport`.
  return mergeProps(themeAttrs.value.viewport, attrs, {
    ...viewport,
    'aria-label': withoutEmptyName(attrs)['aria-label'] ?? viewport['aria-label'],
  });
});

// The pointer, focus and the hotkey work once the viewport is in the layer.
const element = shallowRef<HTMLElement | null>(null);
const follow = (instance: unknown): void => {
  element.value = rootElementOf(instance as Parameters<typeof rootElementOf>[0]) as HTMLElement | null;
};
watch(
  element,
  (viewport, _previous, onCleanup) => {
    if (viewport) onCleanup(ctx.store.connectViewport(viewport, () => hotkey.value));
  },
  { flush: 'post' },
);
</script>

<template>
  <Teleport v-if="ctx.layer.value" :to="ctx.layer.value.element">
    <Primitive :ref="follow" v-bind="bound" :as="as" :as-child="asChild">
      <slot v-if="asChild || hasContent()" />
      <template v-else>
        <ToastRoot v-for="toast in ctx.toasts.value" :key="toast.id" :toast="toast">
          <ToastIcon />
          <ToastTitle />
          <ToastDescription />
          <ToastAction />
          <ToastClose />
        </ToastRoot>
      </template>
    </Primitive>
  </Teleport>
</template>
