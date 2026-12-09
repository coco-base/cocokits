import type { ToastConfig } from './toast.types';

export type { ToastConfig };

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every toast, as the app-wide `toast` key. */
    readonly toast?: ToastConfig | undefined;
  }
}
