import { InjectionToken, type Provider, type Signal } from '@angular/core';
import { provideComponentConfig } from '@cocokits/angular-core';

/**
 * The configuration of every File upload below the provider. Give it with `provideCckFileUploadConfig()`,
 * `CCK_FILE_UPLOAD_CONFIG` or the `fileUpload` key of `provideCckConfig()`. An input on a File upload wins over it,
 * then the nearest provider, then the app-wide key, then the built-in default.
 */
export interface CckFileUploadConfig {
  /**
   * The file types a pick or a drop accepts, in the native `accept` format, for example `image/*,.pdf`. When not set, every type passes.
   * @defaultValue undefined
   */
  readonly accept?: string | undefined;
  /**
   * Whether the user can choose more than one file.
   * @defaultValue false
   */
  readonly multiple?: boolean | undefined;
  /**
   * The most files the value may hold. It works with `multiple`. When not set, there is no limit.
   * @defaultValue undefined
   */
  readonly maxFiles?: number | undefined;
  /**
   * The largest file, in bytes. When not set, there is no limit.
   * @defaultValue undefined
   */
  readonly maxSize?: number | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The configuration of every File upload, app-wide. */
    fileUpload?: CckFileUploadConfig | undefined;
  }
}

/**
 * The configuration of every File upload below the provider. A raw `useValue` is the whole config of this level; use `provideCckFileUploadConfig()` to merge with the config above.
 *
 * @example
 * providers: [{ provide: CCK_FILE_UPLOAD_CONFIG, useValue: { maxSize: 1_000_000 } }]
 */
export const CCK_FILE_UPLOAD_CONFIG: InjectionToken<CckFileUploadConfig | Signal<CckFileUploadConfig>> =
  new InjectionToken<CckFileUploadConfig | Signal<CckFileUploadConfig>>('CCK_FILE_UPLOAD_CONFIG');

/**
 * Gives the configuration to every File upload below it. It merges key by key over the config of a provider above.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * providers: [provideCckFileUploadConfig({ maxSize: 1_000_000, accept: 'image/*' })]
 */
export function provideCckFileUploadConfig(config: CckFileUploadConfig | Signal<CckFileUploadConfig>): Provider {
  return provideComponentConfig(CCK_FILE_UPLOAD_CONFIG, config);
}
