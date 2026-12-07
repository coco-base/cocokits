import { CckAlertDialog, CckConfirmDialog, CckPromptDialog } from './message-dialog-template';

export { CckMessageDialog } from './message-dialog';
export { CckAlertDialog, CckConfirmDialog, CckPromptDialog } from './message-dialog-template';
export { CCK_MESSAGE_DIALOG_CONFIG, provideCckMessageDialogConfig } from './message-dialog-config';
export type { CckMessageDialogConfig } from './message-dialog-config';
export type { CckAlertDialogOptions, CckConfirmDialogOptions, CckPromptDialogOptions } from './message-dialog-types';
export type {
  MessageDialogField,
  MessageDialogFieldValue,
  MessageDialogInputType,
  MessageDialogLabels,
  MessageDialogOption,
  MessageDialogOptions,
  MessageDialogType,
  MessageDialogValidate,
} from '@cocokits/machines/message-dialog';

/**
 * Everything you need to write an Alert, Confirm or Prompt dialog in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckMessageDialogImports]
 */
export const CckMessageDialogImports = [CckAlertDialog, CckConfirmDialog, CckPromptDialog] as const;
