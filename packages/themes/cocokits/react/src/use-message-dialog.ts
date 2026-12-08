'use client';

import { createElement, useMemo, type ComponentType, type ReactNode } from 'react';
import {
  useMessageDialogOpener,
  type AlertDialogOptions as BaseAlertDialogOptions,
  type ConfirmDialogOptions as BaseConfirmDialogOptions,
  type MessageDialogField,
  type MessageDialogFieldValue,
  type MessageDialogScope,
  type PromptDialogOptions as BasePromptDialogOptions,
} from '@cocokits/react/message-dialog';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { MessageDialogTone } from './message-dialog-tone';

/** The cocokits option of one call. */
interface ToneOption {
  /**
   * Color family of the icon and the confirm button of this call; `danger` for an action that cannot be undone. When
   * it is left out the `ThemeProvider` override, then the config default applies; `null` removes the attribute.
   *
   * @cckSemantic message-dialog.tone
   */
  readonly tone?: MessageDialogTone | null | undefined;
}

/** The options of `alert`: the base options plus `tone`. */
export interface AlertDialogOptions extends BaseAlertDialogOptions, ToneOption {}

/** The options of `confirm`: the base options plus `tone`. */
export interface ConfirmDialogOptions extends BaseConfirmDialogOptions, ToneOption {}

/** The options of `prompt`: the base options plus `tone`. */
export interface PromptDialogOptions<F extends MessageDialogField<unknown> = MessageDialogField<unknown>>
  extends BasePromptDialogOptions<F>, ToneOption {}

/** The three functions of the themed `useMessageDialog()`. */
export interface MessageDialogApi {
  /** Opens an Alert with the look of `tone`. The Promise resolves when the dialog has closed. */
  alert(options: AlertDialogOptions): Promise<void>;
  /** Opens a Confirm with the look of `tone`. The Promise gives `true` for Confirm and `false` for the rest. */
  confirm(options: ConfirmDialogOptions): Promise<boolean>;
  /** Opens a Prompt with the look of `tone`. The Promise gives the value, or `undefined` when cancelled. */
  prompt<F extends MessageDialogField<unknown>>(
    options: PromptDialogOptions<F>,
  ): Promise<MessageDialogFieldValue<F> | undefined>;
}

/** One scope per `tone` value: the identity is stable, so an open dialog is not remounted. */
const scopes = new Map<MessageDialogTone | null, MessageDialogScope>();

function scopeOf(tone: MessageDialogTone | null): MessageDialogScope {
  let scope = scopes.get(tone);
  if (!scope) {
    const Scope: ComponentType<{ readonly children?: ReactNode }> = ({ children }) =>
      createElement(ThemeOptionsProvider, { componentName: 'message-dialog', options: { tone }, children });
    Scope.displayName = `MessageDialogTone(${tone ?? 'none'})`;
    scope = Scope;
    scopes.set(tone, scope);
  }
  return scope;
}

/**
 * The functions that open a message dialog from code, with the cocokits `tone`. Each is one call of the base
 * `useMessageDialog()` and adds the option to that call only: a call without `tone` takes the `ThemeProvider`
 * override, then the default; `null` removes the attribute. It needs the base `MessageDialogProvider` above the
 * component, and the returned object keeps its identity. The base hook keeps working below the same provider.
 *
 * @example
 * const dialogs = useMessageDialog();
 * if (await dialogs.confirm({ title: 'Delete project?', description: name, confirmText: 'Delete', tone: 'danger' })) remove();
 * @returns The three functions.
 */
export function useMessageDialog(): MessageDialogApi {
  const open = useMessageDialogOpener();
  return useMemo<MessageDialogApi>(() => {
    const call = (type: 'alert' | 'confirm' | 'prompt', { tone, ...options }: ToneOption): Promise<never> => {
      const scope = tone === undefined ? undefined : scopeOf(tone);
      return (open as (type: string, options: unknown, scope?: MessageDialogScope) => Promise<never>)(
        type,
        options,
        scope,
      );
    };
    return {
      alert: (options) => call('alert', options),
      confirm: (options) => call('confirm', options),
      prompt: (options) => call('prompt', options),
    };
  }, [open]);
}
