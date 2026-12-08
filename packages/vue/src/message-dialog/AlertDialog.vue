<script setup lang="ts">
import MessageDialogView from './internal/MessageDialogView.vue';
import { useMessageDialogForm } from './use-message-dialog-form';
import type { AlertDialogEmits, AlertDialogProps } from './message-dialog.types';

defineOptions({ name: 'CckAlertDialog', inheritAttrs: false });

const props = withDefaults(defineProps<AlertDialogProps>(), {
  open: undefined,
  defaultOpen: false,
  confirmText: undefined,
  icon: undefined,
  closable: undefined,
  autoFocus: undefined,
  restoreFocus: undefined,
  closeOnNavigation: undefined,
});
const emit = defineEmits<AlertDialogEmits>();
defineSlots<{
  /**
   * Your own content. It shows in the body after the description. When not set, the body holds only the description.
   *
   * @example
   * <AlertDialog v-model:open="open" title="Saved" description="Done."><p>Own content</p></AlertDialog>
   */
  default?(): unknown;
}>();

const { open, options, close } = useMessageDialogForm(props);
</script>

<template>
  <MessageDialogView type="alert" :options="options" :open="open" @request-close="close" @closed="emit('close')">
    <slot />
  </MessageDialogView>
</template>
