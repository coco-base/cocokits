'use client';

import type { ReactElement } from 'react';
import {
  AlertDialog as BaseAlertDialog,
  ConfirmDialog as BaseConfirmDialog,
  PromptDialog as BasePromptDialog,
  type AlertDialogProps as BaseAlertDialogProps,
  type ConfirmDialogProps as BaseConfirmDialogProps,
  type MessageDialogField,
  type PromptDialogProps as BasePromptDialogProps,
} from '@cocokits/react/message-dialog';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { MessageDialogTone } from './message-dialog-tone';

/** The cocokits option of a message dialog written in a template. */
interface ToneProp {
  /**
   * Color family of the icon and the confirm button; `danger` for an action that cannot be undone. It resolves in
   * order: this prop, then the `ThemeProvider` override, then the config default; `null` removes the attribute.
   *
   * @cckSemantic message-dialog.tone
   */
  readonly tone?: MessageDialogTone | null | undefined;
}

/** Props of the themed {@link AlertDialog}: the base props plus `tone`. */
export interface AlertDialogProps extends BaseAlertDialogProps, ToneProp {}

/** Props of the themed {@link ConfirmDialog}: the base props plus `tone`. */
export interface ConfirmDialogProps extends BaseConfirmDialogProps, ToneProp {}

/** Props of the themed {@link PromptDialog}: the base props plus `tone`. */
export interface PromptDialogProps<F extends MessageDialogField<unknown> = MessageDialogField<unknown>>
  extends BasePromptDialogProps<F>, ToneProp {}

/**
 * The cocokits Alert in a template. It renders the base Alert and gives it `tone`, which draws `data-cck-color` on
 * the icon and the confirm button. The theme needs a `ThemeProvider`.
 *
 * @example
 * <AlertDialog open={open} onOpenChange={setOpen} title="Saved" description="Done." tone="success" icon="check" />
 * @cckPart alertDialog
 * @param props - The base props and `tone`.
 * @returns The dialog.
 */
export function AlertDialog({ tone, ...props }: AlertDialogProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="message-dialog" options={{ tone }}>
      <BaseAlertDialog {...props} />
    </ThemeOptionsProvider>
  );
}

/**
 * The cocokits Confirm in a template. It renders the base Confirm and gives it `tone`, which draws `data-cck-color`
 * on the icon and the confirm button. The theme needs a `ThemeProvider`.
 *
 * @example
 * <ConfirmDialog open={open} onOpenChange={setOpen} title="Delete project?" description="This cannot be undone." tone="danger" />
 * @cckPart confirmDialog
 * @param props - The base props and `tone`.
 * @returns The dialog.
 */
export function ConfirmDialog({ tone, ...props }: ConfirmDialogProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="message-dialog" options={{ tone }}>
      <BaseConfirmDialog {...props} />
    </ThemeOptionsProvider>
  );
}

/**
 * The cocokits Prompt in a template. It renders the base Prompt and gives it `tone`, which draws `data-cck-color` on
 * the icon and the confirm button. The theme needs a `ThemeProvider`.
 *
 * @example
 * <PromptDialog open={open} onOpenChange={setOpen} title="Rename" field={{ type: 'input', label: 'Name' }} tone="info" />
 * @cckPart promptDialog
 * @param props - The base props and `tone`.
 * @returns The dialog.
 */
export function PromptDialog<F extends MessageDialogField<unknown>>({
  tone,
  ...props
}: PromptDialogProps<F>): ReactElement {
  return (
    <ThemeOptionsProvider componentName="message-dialog" options={{ tone }}>
      <BasePromptDialog {...props} />
    </ThemeOptionsProvider>
  );
}
