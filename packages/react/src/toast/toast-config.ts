'use client';

import { toastDefaultHotkey, toastDefaults, toastLabels } from '@cocokits/machines/toast';
import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { ToastConfig } from './toast-config.types';

/** The built-in config of a Toast. */
const TOAST_DEFAULTS = {
  duration: toastDefaults.duration,
  limit: toastDefaults.limit,
  hotkey: toastDefaultHotkey,
  labels: toastLabels,
} satisfies ToastConfig;

const { ConfigProvider, useConfig } = createComponentConfig('toast', TOAST_DEFAULTS);

/**
 * Gives the `ToastConfig` keys, as props, to every Toast Provider and Viewport inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above, and `labels` merge one text at a time. The props of the Toast Provider and Viewport win over it, and it wins over the app-wide `toast` key of `ConfigProvider`.
 *
 * @example
 * <ToastConfigProvider duration={8000} limit={5}>
 *   <Toast.Provider>...</Toast.Provider>
 * </ToastConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const ToastConfigProvider: ComponentConfigProvider<ToastConfig> = ConfigProvider;

/** Reads the config of the Toast being rendered. @internal */
export const useToastConfig: ComponentConfigTools<
  ToastConfig,
  'duration' | 'limit' | 'hotkey' | 'labels'
>['useConfig'] = useConfig;
