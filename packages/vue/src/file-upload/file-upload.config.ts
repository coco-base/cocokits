import { FILE_UPLOAD_CONFIG_DEFAULTS } from '@cocokits/machines/file-upload';
import { createComponentConfig } from '@cocokits/vue-core';

/**
 * The defaults of every File upload below the provider. A prop of the `FileUploadRoot` wins over it, and it wins
 * over the app-wide `fileUpload` key. Each key means the same as the prop of the root.
 */
export interface FileUploadConfig {
  /**
   * The native `accept` format, for example `image/*,.pdf`. When not set, every type passes.
   */
  readonly accept?: string | undefined;
  /**
   * Whether the user can choose more than one file. Off, a pick replaces the value.
   *
   * @defaultValue false
   */
  readonly multiple?: boolean | undefined;
  /** The most files the value may hold; used with `multiple`. When not set, there is no limit. */
  readonly maxFiles?: number | undefined;
  /** The largest file in bytes. When not set, there is no limit. */
  readonly maxSize?: number | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the File upload. */
    readonly fileUpload?: FileUploadConfig | undefined;
  }
}

const fileUpload = createComponentConfig('fileUpload', FILE_UPLOAD_CONFIG_DEFAULTS);

/**
 * Sets the defaults of every File upload below the calling component. It merges over an outer call: the nearest
 * value of each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted File uploads).
 * @example
 * provideFileUploadConfig({ maxSize: 1_000_000, accept: 'image/*' });
 */
export const provideFileUploadConfig = fileUpload.provideConfig;

/**
 * Resolves the config of one File upload: its own values, the providers, the app-wide `fileUpload` key, the defaults.
 *
 * @internal
 */
export const useFileUploadConfig = fileUpload.useConfig;
