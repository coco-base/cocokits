'use client';

import type { ReactElement } from 'react';
import {
  messageDialogAnatomy,
  type MessageDialogParts,
  type MessageDialogType,
} from '@cocokits/machines/message-dialog';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { Dialog } from '../dialog';

/** Props of {@link MessageDialogActions}. */
export interface MessageDialogActionsProps {
  readonly type: MessageDialogType;
  /** The props of the two buttons, from the machine. */
  readonly parts: Pick<MessageDialogParts, 'cancel' | 'confirm'>;
  readonly cancelText: string;
  readonly confirmText: string;
  /** The cancel press. */
  readonly onCancel: () => void;
  /** The confirm press of an Alert or a Confirm; the Prompt confirms through its form. */
  readonly onConfirm: () => void;
}

/** The footer of a message dialog: Cancel (not on the Alert) and Confirm. */
export function MessageDialogActions({
  type,
  parts,
  cancelText,
  confirmText,
  onCancel,
  onConfirm,
}: MessageDialogActionsProps): ReactElement {
  const theme = useThemeAttrs(messageDialogAnatomy);
  return (
    <Dialog.Footer>
      {type === 'alert' ? null : (
        <button {...theme.cancel} {...toReactProps(parts.cancel)} onClick={onCancel}>
          {cancelText}
        </button>
      )}
      <button
        {...theme.confirm}
        {...toReactProps(parts.confirm)}
        {...(type === 'prompt' ? {} : { onClick: onConfirm })}
      >
        {confirmText}
      </button>
    </Dialog.Footer>
  );
}
