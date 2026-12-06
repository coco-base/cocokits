export { default as DialogRoot } from './DialogRoot.vue';
export { default as DialogTrigger } from './DialogTrigger.vue';
export { default as DialogContent } from './DialogContent.vue';
export { default as DialogHeader } from './DialogHeader.vue';
export { default as DialogBody } from './DialogBody.vue';
export { default as DialogFooter } from './DialogFooter.vue';
export { default as DialogTitle } from './DialogTitle.vue';
export { default as DialogDescription } from './DialogDescription.vue';
export { default as DialogClose } from './DialogClose.vue';
export { provideDialogConfig } from './dialog.config';
export type { DialogConfig } from './dialog.config';
export type {
  DialogAutoFocus,
  DialogChangeReason,
  DialogCloseDetails,
  DialogCloseOnNavigation,
  DialogContentEmits,
  DialogContentProps,
  DialogLength,
  DialogRestoreFocus,
  DialogRole,
  DialogRootEmits,
  DialogRootProps,
  DialogTriggerProps,
} from './dialog.types';
export type {
  DialogBodyProps,
  DialogCloseProps,
  DialogDescriptionProps,
  DialogFooterProps,
  DialogHeaderProps,
  DialogTitleProps,
} from './dialog-parts.types';
