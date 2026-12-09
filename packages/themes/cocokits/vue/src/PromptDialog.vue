<script setup lang="ts" generic="F extends MessageDialogField<unknown>">
import { PromptDialog as BasePromptDialog, type MessageDialogField } from '@cocokits/vue/message-dialog';
import { provideThemeOptions } from '@cocokits/vue-core';
import { forwardModels } from './forward-models';
import type { PromptDialogEmits, PromptDialogProps } from './message-dialog.types';

defineOptions({ name: 'PromptDialog' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<PromptDialogProps<F>>(), {
  open: undefined,
  defaultOpen: undefined,
  description: undefined,
  confirmText: undefined,
  cancelText: undefined,
  icon: undefined,
  closable: undefined,
  autoFocus: undefined,
  restoreFocus: undefined,
  closeOnNavigation: undefined,
  tone: undefined,
});
const emit = defineEmits<PromptDialogEmits<F>>();
defineSlots<{
  /**
   * Your own content. It shows in the body after the description, before the field. When not set, the body holds only
   * the description and the field.
   */
  default?(): unknown;
}>();

// The base decides between controlled, local state and the start value: it gets the model only as the consumer wrote it.
const models = forwardModels(props, {
  open: (value: boolean) => {
    emit('update:open', value);
  },
});
provideThemeOptions('message-dialog', () => ({ tone: props.tone }));
</script>

<template>
  <BasePromptDialog
    v-bind="models()"
    :default-open="defaultOpen"
    :title="title"
    :description="description"
    :field="field"
    :confirm-text="confirmText"
    :cancel-text="cancelText"
    :icon="icon"
    :closable="closable"
    :auto-focus="autoFocus"
    :restore-focus="restoreFocus"
    :close-on-navigation="closeOnNavigation"
    @close="(result) => emit('close', result as never)"
  >
    <slot />
  </BasePromptDialog>
</template>
