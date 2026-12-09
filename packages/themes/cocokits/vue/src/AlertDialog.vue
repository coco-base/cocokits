<script setup lang="ts">
import { AlertDialog as BaseAlertDialog } from '@cocokits/vue/message-dialog';
import { provideThemeOptions } from '@cocokits/vue-core';
import { forwardModels } from './forward-models';
import type { AlertDialogEmits, AlertDialogProps } from './message-dialog.types';

defineOptions({ name: 'AlertDialog' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<AlertDialogProps>(), {
  open: undefined,
  defaultOpen: undefined,
  confirmText: undefined,
  icon: undefined,
  closable: undefined,
  autoFocus: undefined,
  restoreFocus: undefined,
  closeOnNavigation: undefined,
  tone: undefined,
});
const emit = defineEmits<AlertDialogEmits>();
defineSlots<{
  /** Your own content. It shows in the body after the description. When not set, the body holds only the description. */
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
  <BaseAlertDialog
    v-bind="models()"
    :default-open="defaultOpen"
    :title="title"
    :description="description"
    :confirm-text="confirmText"
    :icon="icon"
    :closable="closable"
    :auto-focus="autoFocus"
    :restore-focus="restoreFocus"
    :close-on-navigation="closeOnNavigation"
    @close="emit('close')"
  >
    <slot />
  </BaseAlertDialog>
</template>
