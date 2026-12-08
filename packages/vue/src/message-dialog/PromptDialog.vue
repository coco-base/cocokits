<script setup lang="ts" generic="F extends MessageDialogField<unknown>">
import type { MessageDialogField, MessageDialogFieldValue } from '@cocokits/machines/message-dialog';
import MessageDialogView from './internal/MessageDialogView.vue';
import PromptControl from './internal/PromptControl.vue';
import { useMessageDialogForm } from './use-message-dialog-form';
import type { PromptDialogEmits, PromptDialogProps } from './message-dialog.types';

defineOptions({ name: 'CckPromptDialog', inheritAttrs: false });

const props = withDefaults(defineProps<PromptDialogProps<F>>(), {
  open: undefined,
  defaultOpen: false,
  description: undefined,
  confirmText: undefined,
  cancelText: undefined,
  icon: undefined,
  closable: undefined,
  autoFocus: undefined,
  restoreFocus: undefined,
  closeOnNavigation: undefined,
});
const emit = defineEmits<PromptDialogEmits<F>>();
defineSlots<{
  /**
   * Your own content. It shows in the body after the description, before the field. When not set, the body holds only
   * the description and the field.
   *
   * @example
   * <PromptDialog v-model:open="open" title="Rename" :field="field"><p>Own content</p></PromptDialog>
   */
  default?(): unknown;
}>();

const { open, options, close } = useMessageDialogForm(props);
</script>

<template>
  <MessageDialogView
    type="prompt"
    :options="options"
    :open="open"
    :field-view="PromptControl"
    @request-close="close"
    @closed="(result) => emit('close', result as MessageDialogFieldValue<F> | undefined)"
  >
    <slot />
  </MessageDialogView>
</template>
