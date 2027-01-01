'use client';

import type { ReactElement } from 'react';
import type { ReasonChangeEvent } from '@cocokits/shared';
import { useControllableState } from '../internal/use-controllable-state';
import { MessageDialogView, type MessageDialogViewProps } from './message-dialog-view';
import type {
  AlertDialogProps,
  ConfirmDialogProps,
  MessageDialogType,
  PromptDialogProps,
} from './message-dialog.types';

type FormProps = AlertDialogProps | ConfirmDialogProps | PromptDialogProps;

/**
 * The template form of the three dialogs: the same view as a call, with an `open` state the author owns and one
 * `onClose` that carries the answer.
 */
export function MessageDialogForm({
  type,
  control,
  ...props
}: FormProps & {
  readonly type: MessageDialogType;
  readonly control?: MessageDialogViewProps['control'];
}): ReactElement {
  const { open: openProp, defaultOpen = false, onOpenChange, onClose, children, ...options } = props;
  const [open, setOpen] = useControllableState<boolean, ReasonChangeEvent<'close'>>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: (next) => {
      onOpenChange?.(next);
    },
    name: '<MessageDialog open>',
  });
  return (
    <MessageDialogView
      type={type}
      options={options}
      control={control}
      open={open}
      onOpenChange={() => {
        setOpen(false, { reason: 'close', event: null });
      }}
      onClosed={(result) => {
        (onClose as ((result: unknown) => void) | undefined)?.(result);
      }}
    >
      {children}
    </MessageDialogView>
  );
}
