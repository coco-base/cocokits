<script setup lang="ts">
import MessageDialogView from './internal/MessageDialogView.vue';
import { useMessageDialogForm } from './use-message-dialog-form';
import type { ConfirmDialogEmits, ConfirmDialogProps } from './message-dialog.types';

defineOptions({ name: 'CckConfirmDialog', inheritAttrs: false });

const props = withDefaults(defineProps<ConfirmDialogProps>(), {
  open: undefined,
  defaultOpen: false,
  confirmText: undefined,
  cancelText: undefined,
  icon: undefined,
  closable: undefined,
  autoFocus: undefined,
  restoreFocus: undefined,
  closeOnNavigation: undefined,
});
const emit = defineEmits<ConfirmDialogEmits>();
defineSlots<{
  /**
   * Your own content. It shows in the body after the description. When not set, the body holds only the description.
   *
   * @example
   * <ConfirmDialog v-model:open="open" title="Delete?" description="Sure?"><p>Own content</p></ConfirmDialog>
   */
  default?(): unknown;
}>();

const { open, options, close } = useMessageDialogForm(props);
</script>

<template>
  <MessageDialogView
    type="confirm"
    :options="options"
    :open="open"
    @request-close="close"
    @closed="(result) => emit('close', result as boolean)"
  >
    <slot />
  </MessageDialogView>
</template>
