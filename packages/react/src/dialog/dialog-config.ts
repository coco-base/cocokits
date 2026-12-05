'use client';

import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { DialogConfig } from './dialog-config.types';

/** The built-in config of a Dialog; a key without a value here (the sizes, `role`, `autoFocus`) has no default. */
const DIALOG_DEFAULTS = {
  modal: true,
  disableClose: false,
  closeOnNavigation: true,
  restoreFocus: true,
} satisfies DialogConfig;

const { ConfigProvider, useConfig } = createComponentConfig('dialog', DIALOG_DEFAULTS);

/**
 * Gives the {@link DialogConfig} keys, as props, to every Dialog inside it. A provider inside another one takes each
 * key it leaves out from the one above. The props of `Dialog.Root` win over it, and it wins over the app-wide `dialog`
 * key of `ConfigProvider`. It renders no element. A `closePredicate` is replaced as a whole, never merged.
 *
 * @example
 * <DialogConfigProvider disableClose maxWidth={480}>
 *   <Dialog.Root>...</Dialog.Root>
 * </DialogConfigProvider>
 * @internal Not an anatomy part, so the API extraction skips it: the Configuration section of the page names it.
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const DialogConfigProvider: ComponentConfigProvider<DialogConfig> = ConfigProvider;

/** Reads the config of the Dialog being rendered. @internal */
export const useDialogConfig: ComponentConfigTools<
  DialogConfig,
  'modal' | 'disableClose' | 'closeOnNavigation' | 'restoreFocus'
>['useConfig'] = useConfig;
