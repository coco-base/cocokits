<script setup lang="ts">
import { ToastViewport as BaseToastViewport } from '@cocokits/vue/toast';
import { provideThemeOptions } from '@cocokits/vue-core';
import type { ToastViewportProps } from './toast.types';

defineOptions({ name: 'ToastViewport' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<ToastViewportProps>(), {
  as: undefined,
  asChild: undefined,
  hotkey: undefined,
  labels: undefined,
  placement: undefined,
});

defineSlots<{
  /** The toasts: a `ToastRoot` for each toast. When not set, the viewport draws every toast. */
  default?(): unknown;
}>();

provideThemeOptions('toast', () => ({ placement: props.placement }));
</script>

<template>
  <BaseToastViewport :as="as" :as-child="asChild" :hotkey="hotkey" :labels="labels">
    <template v-if="$slots.default" #default><slot /></template>
  </BaseToastViewport>
</template>
