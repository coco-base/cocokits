'use client';

import { useId, type ComponentType, type ReactElement, type ReactNode } from 'react';
import {
  getMessageDialogAnswer,
  getMessageDialogProps,
  messageDialogAnatomy,
  messageDialogLabels,
  type MessageDialogField,
  type MessageDialogOptions,
  type MessageDialogType,
} from '@cocokits/machines/message-dialog';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { Dialog, type DialogChangeDetails } from '../dialog';
import { SvgIcon } from '../svg-icon';
import { useMessageDialogConfig } from './message-dialog-config';
import { MessageDialogActions } from './message-dialog-actions';
import type { PromptControlProps } from './message-dialog-field';
import type { PromptDialogOptions } from './message-dialog.types';
import { useAnswer } from './use-answer';
import { focusField, usePrompt } from './use-prompt';

/** The options the view reads: the plain data of the three calls, with the Dialog members. */
export type MessageDialogViewOptions = MessageDialogOptions &
  Pick<PromptDialogOptions, 'autoFocus' | 'restoreFocus' | 'closeOnNavigation'> & {
    readonly field?: MessageDialogField<unknown> | undefined;
  };

/** Props of the {@link MessageDialogView}. */
export interface MessageDialogViewProps {
  readonly type: MessageDialogType;
  readonly options: MessageDialogViewOptions;
  /** Whether the dialog is open; the parent owns it. */
  readonly open: boolean;
  /** The dialog closes itself (an answer, or a navigation): the parent turns `open` off. */
  readonly onOpenChange: (open: false) => void;
  /** The dialog is closed and the focus is back: once per open period, with the answer. */
  readonly onClosed: (result: unknown) => void;
  /**
   * The control of the Prompt's field. Only the Prompt and the provider give it, so an Alert and a Confirm do not load
   * the controls of the field.
   */
  readonly control?: ComponentType<PromptControlProps> | undefined;
  /** The content of the template form, shown after the description. */
  readonly children?: ReactNode;
}

const NAVIGATION_EVENTS = new Set(['popstate', 'hashchange', 'currententrychange']);

/** The first focus of an Alert and a Confirm: the least destructive action. The Prompt moves it to its control. */
const FIRST_FOCUS = {
  alert: `.${messageDialogAnatomy.classes.confirm}`,
  confirm: `.${messageDialogAnatomy.classes.cancel}`,
} as const;

/**
 * One message dialog: the shipped Dialog with the header, the body and the footer the three dialogs share. It holds
 * the answer rules; the parent holds `open` (a call from code, or the template form).
 *
 * @param props - The type, the options, the open state and the two callbacks.
 * @returns The dialog.
 */
export function MessageDialogView({
  type,
  options,
  open,
  onOpenChange,
  onClosed,
  control: Control,
  children,
}: MessageDialogViewProps): ReactElement {
  const fieldId = useId();
  const config = useMessageDialogConfig({ closable: options.closable });
  const labels = { ...messageDialogLabels, ...config.labels };
  const theme = useThemeAttrs(messageDialogAnatomy);
  const prompt = type === 'prompt';

  const { give, answered, finish } = useAnswer(type, open, onOpenChange, onClosed);
  const { value, error, pending, formRef, chipsRef, change, submit } = usePrompt(
    options.field,
    open,
    labels.required,
    give,
    answered,
  );
  const parts = getMessageDialogProps({ type, fieldId, pending });
  const cancelValue = getMessageDialogAnswer(type, 'cancel');
  const confirmText = options.confirmText ?? labels.confirm;
  const cancelText = options.cancelText ?? labels.cancel;
  const closable = config.closable;
  const autoFocus = options.autoFocus ?? (prompt ? undefined : FIRST_FOCUS[type]);

  const onDialogChange = (next: boolean, details: DialogChangeDetails): void => {
    if (next) return;
    if (details.event && NAVIGATION_EVENTS.has(details.event.type)) onOpenChange(false);
    else give(cancelValue);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={onDialogChange}
      closePredicate={({ reason }) => reason !== 'outside-press'}
      {...(type === 'prompt' ? {} : { role: 'alertdialog' as const })}
      {...(autoFocus === undefined ? {} : { autoFocus })}
      {...(options.restoreFocus === undefined ? {} : { restoreFocus: options.restoreFocus })}
      {...(options.closeOnNavigation === undefined ? {} : { closeOnNavigation: options.closeOnNavigation })}
    >
      <Dialog.Content
        onOpenAutoFocus={(event) => {
          if (!prompt || options.autoFocus !== undefined || !formRef.current) return;
          event.preventDefault();
          focusField(formRef.current, chipsRef.current);
        }}
        onCloseAutoFocus={() => {
          // After the Dialog has moved the focus back.
          queueMicrotask(finish);
        }}
      >
        <div {...theme.root} {...toReactProps(parts.root)}>
          <Dialog.Header>
            {options.icon === undefined || options.icon === '' ? null : (
              <span {...theme.icon} {...toReactProps(parts.icon)}>
                <SvgIcon iconName={options.icon} />
              </span>
            )}
            <Dialog.Title>{options.title}</Dialog.Title>
            {closable ? (
              <Dialog.Close aria-label={labels.close}>
                <SvgIcon iconName="close" />
              </Dialog.Close>
            ) : null}
          </Dialog.Header>
          <Dialog.Body>
            {options.description ? <Dialog.Description>{options.description}</Dialog.Description> : null}
            {children}
            {options.field === undefined || Control === undefined ? null : (
              <form
                {...theme.field}
                {...toReactProps(parts.field)}
                ref={formRef}
                onSubmit={(event) => {
                  event.preventDefault();
                  submit();
                }}
              >
                <Control
                  field={options.field}
                  value={value}
                  onValueChange={change}
                  error={error}
                  onEnter={submit}
                  chipsRef={chipsRef}
                />
              </form>
            )}
          </Dialog.Body>
          <MessageDialogActions
            type={type}
            parts={parts}
            cancelText={cancelText}
            confirmText={confirmText}
            onCancel={() => {
              give(cancelValue);
            }}
            onConfirm={() => {
              give(getMessageDialogAnswer(type, 'confirm'));
            }}
          />
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
