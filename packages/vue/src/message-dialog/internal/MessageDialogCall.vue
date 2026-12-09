<script setup lang="ts">
import { ref, type FunctionalComponent } from 'vue';
import MessageDialogView from './MessageDialogView.vue';
import PromptControl from './PromptControl.vue';
import type { MessageDialogCall } from '../message-dialog-call.types';

defineOptions({ name: 'CckMessageDialogCall', inheritAttrs: false });

const props = defineProps<{
  /** The open call. */
  readonly call: MessageDialogCall;
}>();
const emit = defineEmits<{
  /** The dialog has closed, the focus is back and the call is answered. */
  done: [id: number];
}>();

/** The scope of a call that has none: renders its content as it is. */
const Passthrough: FunctionalComponent = (_props, { slots }) => slots.default?.();
const open = ref(true);
</script>

<template>
  <component :is="call.scope ?? Passthrough">
    <MessageDialogView
      :type="call.type"
      :options="call.options"
      :open="open"
      :field-view="call.type === 'prompt' ? PromptControl : undefined"
      @request-close="open = false"
      @closed="
        (result) => {
          props.call.resolve(result);
          emit('done', props.call.id);
        }
      "
    />
  </component>
</template>
