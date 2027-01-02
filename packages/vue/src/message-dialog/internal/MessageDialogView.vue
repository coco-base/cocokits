<script setup lang="ts">
import { computed, mergeProps, useId, type Component } from 'vue';
import {
  getMessageDialogAnswer,
  getMessageDialogProps,
  messageDialogAnatomy,
  messageDialogLabels,
  type MessageDialogType,
} from '@cocokits/machines/message-dialog';
import { useThemeAttrs } from '@cocokits/vue-core';
import {
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '../../dialog';
import type { DialogCloseDetails } from '../../dialog';
import { SvgIcon } from '../../svg-icon';
import { useMessageDialogConfig } from '../message-dialog.config';
import { useAnswer } from '../use-answer';
import { usePrompt } from '../use-prompt';
import type { MessageDialogViewOptions } from '../message-dialog-view.types';

defineOptions({ name: 'CckMessageDialogView', inheritAttrs: false });

const props = defineProps<{
  /** Which dialog it is. */
  readonly type: MessageDialogType;
  /** The plain data of the call, with the Dialog members. */
  readonly options: MessageDialogViewOptions;
  /** Whether the dialog is open; the parent owns it. */
  readonly open: boolean;
  /**
   * The component that renders the field of a Prompt. Only the Prompt and the provider pass it, so an Alert and a
   * Confirm do not load the controls.
   */
  readonly fieldView?: Component | undefined;
}>();
const emit = defineEmits<{
  /** The dialog closes itself (an answer, or a navigation): the parent turns `open` off. */
  requestClose: [];
  /** The dialog is closed and the focus is back: once per open period, with the answer. */
  closed: [result: unknown];
}>();
defineSlots<{
  /** The content of the template form, shown after the description. */
  default?(): unknown;
}>();

/** The first focus of an Alert and a Confirm: the least destructive action. The Prompt moves it to its control. */
const FIRST_FOCUS = {
  alert: `.${messageDialogAnatomy.classes.confirm}`,
  confirm: `.${messageDialogAnatomy.classes.cancel}`,
} as const;

const config = useMessageDialogConfig(() => ({ closable: props.options.closable }));
const labels = computed(() => ({ ...messageDialogLabels, ...config.value.labels }));
const themeAttrs = useThemeAttrs(messageDialogAnatomy);
const prompt = computed(() => props.type === 'prompt');
const openRef = computed(() => props.open);

const { give, answered, finish } = useAnswer(
  props.type,
  openRef,
  () => {
    emit('requestClose');
  },
  (result) => {
    emit('closed', result);
  },
);
const { value, error, pending, formRef, controlRef, change, submit } = usePrompt(
  () => props.options.field,
  openRef,
  () => labels.value.required,
  give,
  answered,
);

const fieldId = `${useId()}-field`;
const parts = computed(() => getMessageDialogProps({ type: props.type, fieldId, pending: pending.value }));
const bound = (part: 'root' | 'icon' | 'field' | 'cancel' | 'confirm') =>
  mergeProps(themeAttrs.value[part], { ...parts.value[part] });
const cancelValue = getMessageDialogAnswer(props.type, 'cancel');
const autoFocus = computed(
  () => props.options.autoFocus ?? (props.type === 'prompt' ? undefined : FIRST_FOCUS[props.type]),
);
const role = computed(() => (props.type === 'prompt' ? undefined : ('alertdialog' as const)));

/** A press on the backdrop never answers; every other close the dialog starts is a cancel. */
const allowClose = ({ reason }: DialogCloseDetails): boolean => reason !== 'outside-press';
/** The dialog closed itself: Escape, the close button or a navigation. All answer as a cancel. */
function onDialogChange(next: boolean): void {
  if (!next) give(cancelValue);
}
/** The confirm press of an Alert or a Confirm; the Prompt confirms through its form. */
function onConfirm(): void {
  if (props.type !== 'prompt') give(getMessageDialogAnswer(props.type, 'confirm'));
}
function onOpenAutoFocus(event: Event): void {
  if (!prompt.value || props.options.autoFocus !== undefined || !formRef.value) return;
  event.preventDefault();
  controlRef.value?.focus(formRef.value);
}
function onCloseAutoFocus(): void {
  // After the Dialog has moved the focus back.
  queueMicrotask(finish);
}
</script>

<template>
  <DialogRoot
    :open="open"
    :role="role"
    :close-predicate="allowClose"
    :auto-focus="autoFocus"
    :restore-focus="options.restoreFocus"
    :close-on-navigation="options.closeOnNavigation"
    @update:open="onDialogChange"
  >
    <DialogContent @open-auto-focus="onOpenAutoFocus" @close-auto-focus="onCloseAutoFocus">
      <div v-bind="bound('root')">
        <DialogHeader>
          <span v-if="options.icon" v-bind="bound('icon')"><SvgIcon :icon-name="options.icon" /></span>
          <DialogTitle>{{ options.title }}</DialogTitle>
          <DialogClose v-if="config.closable" :aria-label="labels.close"><SvgIcon icon-name="close" /></DialogClose>
        </DialogHeader>
        <DialogBody>
          <DialogDescription v-if="options.description">{{ options.description }}</DialogDescription>
          <slot />
          <form
            v-if="options.field !== undefined && fieldView !== undefined"
            ref="formRef"
            v-bind="bound('field')"
            @submit.prevent="submit"
          >
            <component
              :is="fieldView"
              ref="controlRef"
              :field="options.field"
              :value="value"
              :error="error"
              @value-change="change"
              @enter="submit"
            />
          </form>
        </DialogBody>
        <DialogFooter>
          <button v-if="type !== 'alert'" v-bind="bound('cancel')" @click="give(cancelValue)">
            {{ options.cancelText ?? labels.cancel }}
          </button>
          <button v-bind="bound('confirm')" @click="onConfirm">
            {{ options.confirmText ?? labels.confirm }}
          </button>
        </DialogFooter>
      </div>
    </DialogContent>
  </DialogRoot>
</template>
