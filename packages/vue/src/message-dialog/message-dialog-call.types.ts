import type { MessageDialogType } from '@cocokits/machines/message-dialog';
import type { MessageDialogViewOptions } from './message-dialog-view.types';
import type { MessageDialogScope } from './message-dialog.types';

/** One open call: its dialog stays in the provider's list until it has closed and answered. */
export interface MessageDialogCall {
  readonly id: number;
  readonly type: MessageDialogType;
  readonly options: MessageDialogViewOptions;
  readonly scope: MessageDialogScope | undefined;
  readonly resolve: (result: unknown) => void;
}
