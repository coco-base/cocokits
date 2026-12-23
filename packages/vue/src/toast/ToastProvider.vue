<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, onUnmounted, provide, shallowRef, watch } from 'vue';
import { createToastLayer, createToastStore, type ToastLayer, type ToastManagerLink } from '@cocokits/machines/toast';
import { isDevelopment, useDirection, useThemeConfig } from '@cocokits/vue-core';
import { useToastConfig } from './toast.config';
import { TOAST_KEY } from './toast.context';
import type { ToastProviderProps } from './toast.types';

defineOptions({ name: 'CckToastProvider' });

const props = withDefaults(defineProps<ToastProviderProps>(), {
  limit: undefined,
  duration: undefined,
  toastManager: undefined,
});
defineSlots<{
  /**
   * The page, with a `ToastViewport` somewhere inside. The provider renders no element around it. When not set,
   * nothing renders.
   *
   * @example
   * <ToastProvider>
   *   <App />
   *   <ToastViewport />
   * </ToastProvider>
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  default?(): unknown;
}>();

const config = useToastConfig(() => ({ duration: props.duration, limit: props.limit }));
const themeConfig = useThemeConfig();
const direction = useDirection();
const layer = shallowRef<ToastLayer | null>(null);
const elements = new Map<string, HTMLElement>();

const store = createToastStore({
  duration: config.value.duration,
  limit: config.value.limit,
  getElement: (id) => elements.get(id) ?? null,
  getLayer: () => layer.value,
  afterRender: (run) => {
    void nextTick(run);
  },
});
const toasts = shallowRef(store.list());
store.subscribe(() => {
  toasts.value = store.list();
});
watch(config, (next) => {
  store.configure({ duration: next.duration, limit: next.limit });
});
provide(TOAST_KEY, { store, toasts, layer, elements });

// Everything below needs the DOM, so it starts after mount: the server and the first client render are empty.
onMounted(() => {
  layer.value = createToastLayer({
    modeCollections: themeConfig.value?.modeCollections,
    getDirection: () => direction.value,
  });
  watch(
    () => props.toastManager,
    (manager, _previous, onCleanup) => {
      if (!manager) return;
      const link = manager as Partial<ToastManagerLink>;
      if (typeof link.attach === 'function') onCleanup(link.attach(store));
      else if (isDevelopment())
        console.error('CocoKits: <ToastProvider toastManager> needs a manager made by createToastManager().');
    },
    { immediate: true },
  );
});
onBeforeUnmount(() => {
  store.destroy();
});
onUnmounted(() => {
  layer.value?.destroy();
});
</script>

<template>
  <slot />
</template>
