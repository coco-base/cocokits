<script setup lang="ts">
import { provide, shallowRef } from 'vue';
import { getMessageDialogAnswer } from '@cocokits/machines/message-dialog';
import MessageDialogCall from './internal/MessageDialogCall.vue';
import { MESSAGE_DIALOG_KEY } from './message-dialog.context';
import type { MessageDialogCall as Call } from './message-dialog-call.types';
import type { MessageDialogViewOptions } from './message-dialog-view.types';
import type {
  AlertDialogOptions,
  ConfirmDialogOptions,
  MessageDialogApi,
  MessageDialogOpener,
  MessageDialogScope,
  MessageDialogType,
  PromptDialogOptions,
} from './message-dialog.types';

defineOptions({ name: 'CckMessageDialogProvider', inheritAttrs: false });

defineSlots<{
  /**
   * The app below the provider. A component in it can call `useMessageDialog()`. When not set, nothing renders.
   *
   * The provider renders no element around it: it adds the dialogs that are open after it.
   *
   * @remarks
   * The config and the theme are read at the provider, not at the component that calls the composable. The config
   * providers and the theme provider above the `MessageDialogProvider` count.
   *
   * A call on the server opens nothing and answers as a dialog closed without an answer.
   *
   * @example
   * <MessageDialogProvider>
   *   <App />
   * </MessageDialogProvider>
   */
  default?(): unknown;
}>();

const calls = shallowRef<readonly Call[]>([]);
let nextId = 0;

const opener = ((type: MessageDialogType, options: MessageDialogViewOptions, scope?: MessageDialogScope) =>
  new Promise<unknown>((resolve) => {
    // Nothing opens on the server.
    if (typeof document === 'undefined') {
      resolve(getMessageDialogAnswer(type, 'unanswered'));
      return;
    }
    calls.value = [...calls.value, { id: nextId++, type, options, scope, resolve }];
  })) as MessageDialogOpener;

const api: MessageDialogApi = {
  alert: (options: AlertDialogOptions) => opener('alert', options),
  confirm: (options: ConfirmDialogOptions) => opener('confirm', options),
  prompt: <F extends PromptDialogOptions['field']>(options: PromptDialogOptions<F>) => opener('prompt', options),
};
provide(MESSAGE_DIALOG_KEY, { opener, api });

function done(id: number): void {
  calls.value = calls.value.filter((call) => call.id !== id);
}
</script>

<template>
  <slot />
  <MessageDialogCall v-for="call in calls" :key="call.id" :call="call" @done="done" />
</template>
