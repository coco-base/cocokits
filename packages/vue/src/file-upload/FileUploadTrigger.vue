<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { fileUploadAnatomy } from '@cocokits/machines/file-upload';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { buttonPartKind, NON_NATIVE_DEFAULTS, nonNativePress, typedForKind } from '../internal/button-part';
import { omit } from '../internal/record';
import { useFileUploadContext } from './file-upload.context';
import type { FileUploadTriggerProps } from './file-upload.types';

defineOptions({ name: 'CckFileUploadTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<FileUploadTriggerProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The content of the trigger: text and icons. With `asChild`, the one child it merges onto, for example your Button.
   * When not set, the trigger is empty and needs `aria-label`.
   *
   * @example
   * <FileUploadTrigger>Choose a file</FileUploadTrigger>
   */
  default?(): unknown;
}>();

const ctx = useFileUploadContext('FileUploadTrigger');
const themeAttrs = useThemeAttrs(fileUploadAnatomy);
const attrs = useAttrs();
const kind = computed(() => buttonPartKind(props.as, props.asChild));
const machine = computed(() => {
  const { trigger } = ctx.parts.value;
  if (kind.value !== 'non-native') return typedForKind(kind.value, trigger);
  // Another element gets `aria-disabled` where a button gets `disabled`, and then also leaves the Tab sequence.
  const disabled = trigger.disabled === true ? { 'aria-disabled': 'true', tabindex: -1 } : {};
  return { ...omit(trigger, 'type', 'disabled'), ...disabled };
});

// A consumer listener runs first (`mergeProps` chains it before ours). A locked root opens nothing; a read-only
// one keeps the focus (`aria-disabled`), so the click is only stopped.
const bound = computed(() =>
  mergeProps(themeAttrs.value.trigger, kind.value === 'non-native' ? NON_NATIVE_DEFAULTS : {}, attrs, {
    ...machine.value,
    ...(kind.value === 'non-native' ? nonNativePress() : {}),
    onClick: (event: Event) => {
      if (event.defaultPrevented) return;
      if (ctx.locked.value) {
        event.preventDefault();
        return;
      }
      ctx.openDialog();
    },
  }),
);
// The state markers win over an `asChild` child's own props.
const priorityAttrs = ['disabled', 'aria-disabled', 'data-disabled', 'data-readonly'];
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot />
  </Primitive>
</template>
