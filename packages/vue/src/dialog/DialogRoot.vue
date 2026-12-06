<script setup lang="ts">
import { computed, onMounted, provide, shallowRef, useId, watch } from 'vue';
import { transitionDialog, type DialogEvent } from '@cocokits/machines/dialog';
import { useDialogConfig } from './dialog.config';
import { DIALOG_KEY } from './dialog.context';
import { watchNavigation } from './dialog-focus';
import { liveElementRef } from '../internal/live-element';
import { useDefaultModel } from '../internal/use-default-model';
import type { DialogRootEmits, DialogRootProps } from './dialog.types';

defineOptions({ name: 'CckDialogRoot', inheritAttrs: false });

const props = withDefaults(defineProps<DialogRootProps>(), {
  open: undefined,
  defaultOpen: false,
  // Unset, the keys of the Dialog config take the value of a provider, the app-wide `dialog` key, then the built-in default.
  modal: undefined,
  unmountOnHide: true,
  role: undefined,
  disableClose: undefined,
  closePredicate: undefined,
  autoFocus: undefined,
  restoreFocus: undefined,
  closeOnNavigation: undefined,
  width: undefined,
  height: undefined,
  minWidth: undefined,
  minHeight: undefined,
  maxWidth: undefined,
  maxHeight: undefined,
});
defineEmits<DialogRootEmits>();
defineSlots<{
  /**
   * The parts of the dialog: a trigger and the content. The slot gives you the open state and a close function. When
   * not set, the dialog has no parts.
   *
   * The root renders no element around them.
   *
   * @example
   * <DialogRoot #default="{ close }">
   *   <DialogTrigger>Delete project</DialogTrigger>
   *   <DialogContent>
   *     <DialogTitle>Delete project</DialogTitle>
   *     <button type="button" @click="remove(); close()">Delete</button>
   *   </DialogContent>
   * </DialogRoot>
   */
  default?(props: {
    /**
     * Whether the dialog is open.
     *
     * @cckSemantic none
     * @cckParity Slot prop: the state of the root.
     */
    open: boolean;
    /**
     * Closes the dialog as `DialogClose` does, and emits `update:open` with `false`.
     *
     * @cckSemantic none
     * @cckParity Slot prop: the close function of the root.
     */
    close: () => void;
  }): unknown;
}>();

const config = useDialogConfig(() => ({
  modal: props.modal,
  role: props.role,
  disableClose: props.disableClose,
  closePredicate: props.closePredicate,
  autoFocus: props.autoFocus,
  restoreFocus: props.restoreFocus,
  closeOnNavigation: props.closeOnNavigation,
  width: props.width,
  height: props.height,
  minWidth: props.minWidth,
  minHeight: props.minHeight,
  maxWidth: props.maxWidth,
  maxHeight: props.maxHeight,
}));
const model = useDefaultModel(props, 'open', props.defaultOpen);
const open = computed(() => model.value === true);
const id = useId();

// Whether the Trigger opened the dialog: focus goes back to it then, whatever had focus when it opened.
const openedByTrigger = shallowRef(false);
watch(open, (isOpen) => {
  if (!isOpen) openedByTrigger.value = false;
});

function send(event: DialogEvent): void {
  const next = transitionDialog({ id, open: open.value, disableClose: config.value.disableClose }, event);
  if (!next || next.open === open.value) return;
  // `disableClose` has been asked already; the predicate sees every other close the dialog starts.
  if (!next.open && config.value.closePredicate?.({ reason: next.reason, event: event.event }) === false) return;
  openedByTrigger.value = next.open && next.reason === 'trigger';
  model.value = next.open; // emits update:open
}

// Closes the way the Close part does; the event is the one the change reports.
function close(): void {
  send({ type: 'CLOSE.CLICK', event: new Event('close') });
}

// A change of the location closes an open dialog, and skips `disableClose` and `closePredicate`.
onMounted(() => {
  watch(
    open,
    (isOpen, _previous, onCleanup) => {
      const mode = config.value.closeOnNavigation ?? true;
      if (!isOpen || mode === false) return;
      onCleanup(
        watchNavigation(mode, () => {
          model.value = false; // emits update:open
        }),
      );
    },
    { immediate: true },
  );
});

const trigger = liveElementRef();

provide(DIALOG_KEY, {
  id,
  open,
  modal: computed(() => config.value.modal !== false),
  role: computed(() => config.value.role),
  disableClose: computed(() => config.value.disableClose === true),
  autoFocus: computed(() => config.value.autoFocus),
  restoreFocus: computed(() => config.value.restoreFocus),
  size: computed(() => ({
    width: config.value.width,
    height: config.value.height,
    minWidth: config.value.minWidth,
    minHeight: config.value.minHeight,
    maxWidth: config.value.maxWidth,
    maxHeight: config.value.maxHeight,
  })),
  unmountOnHide: computed(() => props.unmountOnHide),
  // Nothing is mounted on the server or in the first client render, so the markup matches.
  mounted: shallowRef(false),
  openedByTrigger,
  titles: shallowRef(0),
  descriptions: shallowRef(0),
  triggerElement: trigger.element,
  followTrigger: trigger.follow,
  contentElement: shallowRef(null),
  send,
});
</script>

<template>
  <slot :open="open" :close="close" />
</template>
