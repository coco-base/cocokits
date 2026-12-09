'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import { messageDialogLabels } from '@cocokits/machines/message-dialog';
import type { MessageDialogConfig } from './message-dialog-config.types';

/** The built-in config of the message dialogs. */
const MESSAGE_DIALOG_DEFAULTS = { closable: false, labels: messageDialogLabels } satisfies MessageDialogConfig;

const { ConfigProvider, useConfig } = createComponentConfig('messageDialog', MESSAGE_DIALOG_DEFAULTS);

/**
 * Gives the `MessageDialogConfig` keys, as props, to every message dialog inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The call or the props of the dialog
 * win over it, and it wins over the app-wide `messageDialog` key of `ConfigProvider`.
 *
 * A dialog opened from code reads the providers above its `MessageDialogProvider`.
 *
 * @example
 * <MessageDialogConfigProvider closable labels={{ confirm: 'Yes' }}>
 *   <MessageDialogProvider>...</MessageDialogProvider>
 * </MessageDialogConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const MessageDialogConfigProvider: ComponentConfigProvider<MessageDialogConfig> = ConfigProvider;

/** Reads the config of the message dialog being rendered. @internal */
export const useMessageDialogConfig: ComponentConfigTools<MessageDialogConfig, 'closable' | 'labels'>['useConfig'] =
  useConfig;
