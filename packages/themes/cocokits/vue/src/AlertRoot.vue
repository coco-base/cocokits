<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { AlertRoot as BaseAlertRoot } from '@cocokits/vue/alert';
import { provideThemeOptions } from '@cocokits/vue-core';
import type { AlertRootProps } from './alert.types';

defineOptions({ name: 'AlertRoot' });

const props = withDefaults(defineProps<AlertRootProps>(), {
  role: undefined,
  as: undefined,
  asChild: undefined,
  variant: undefined,
  color: undefined,
  size: undefined,
});

defineSlots<{
  /** The parts of the Alert: an icon, a content part with the title and the description, and optional actions. When not set, the Alert is empty. */
  default?(): unknown;
}>();

const base = useTemplateRef<{ readonly element: Element | null }>('base');

defineExpose({
  /**
   * The DOM element of the Alert: the `<div>`, or the element of the `as` component or `asChild` child.
   * `null` before mount.
   *
   * @cckSemantic none
   * @remarks Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return base.value?.element ?? null;
  },
});

provideThemeOptions('alert', () => ({ variant: props.variant, color: props.color, size: props.size }));
</script>

<template>
  <BaseAlertRoot ref="base" :role="role" :as="as" :as-child="asChild">
    <slot />
  </BaseAlertRoot>
</template>
