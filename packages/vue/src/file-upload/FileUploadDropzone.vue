<script setup lang="ts">
import {
  computed,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useTemplateRef,
  type ComponentPublicInstance,
} from 'vue';
import { createFileDropzone, fileUploadAnatomy } from '@cocokits/machines/file-upload';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { useFileUploadContext } from './file-upload.context';
import type { FileUploadDropzoneProps } from './file-upload.types';

defineOptions({ name: 'CckFileUploadDropzone', inheritAttrs: false });

withDefaults(defineProps<FileUploadDropzoneProps>(), { as: 'div', asChild: false });
defineSlots<{
  /**
   * The content of the dropzone: text, an icon and usually a `FileUploadTrigger`. When not set, the zone is empty.
   *
   * @example
   * <FileUploadDropzone>Drop files here <FileUploadTrigger>or browse</FileUploadTrigger></FileUploadDropzone>
   */
  default?(): unknown;
}>();

const ctx = useFileUploadContext('FileUploadDropzone');
const themeAttrs = useThemeAttrs(fileUploadAnatomy);
const attrs = useAttrs();
const zone = useTemplateRef<ComponentPublicInstance>('zone');
const drag = ref({ dragging: false, rejected: false });
const machine = computed(() => ctx.dropzoneProps(drag.value.dragging, drag.value.rejected));

const bound = computed(() =>
  mergeProps(attrs, themeAttrs.value.dropzone, omit(machine.value, 'class'), {
    class: [machine.value.class, attrs.class],
  }),
);
const priorityAttrs = ['data-dragging', 'data-drag-reject', 'data-disabled', 'data-readonly'];

// The listeners go on after mount: the drag events exist in the browser only.
let handle: ReturnType<typeof createFileDropzone> | undefined;
onMounted(() => {
  const target = rootElementOf(zone.value);
  if (!target) return;
  handle = createFileDropzone(target, {
    isDisabled: () => ctx.parts.value.control.disabled === true,
    isReadOnly: () => ctx.parts.value.control.readOnly === true,
    getAccept: () => ctx.accept.value,
    onDragChange: (state) => {
      drag.value = state;
    },
    onDrop: (files) => {
      ctx.addFiles(files);
    },
  });
});
onBeforeUnmount(() => {
  handle?.destroy();
});
</script>

<template>
  <Primitive ref="zone" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot />
  </Primitive>
</template>
