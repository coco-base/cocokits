'use client';

import { FILE_UPLOAD_CONFIG_DEFAULTS } from '@cocokits/machines/file-upload';
import { createComponentConfig, type ComponentConfigProvider, type ComponentConfigTools } from '@cocokits/react-core';
import type { FileUploadConfig } from './file-upload-config.types';

const { ConfigProvider, useConfig } = createComponentConfig('fileUpload', FILE_UPLOAD_CONFIG_DEFAULTS);

/**
 * Gives the `FileUploadConfig` keys, as props, to every File upload inside it. It renders no element.
 *
 * @remarks
 * A provider inside another one takes each key it leaves out from the one above. The props of the root win over it,
 * and it wins over the app-wide `fileUpload` key of `ConfigProvider`.
 *
 * @example
 * <FileUploadConfigProvider maxSize={5_000_000} accept="image/*">
 *   <FileUpload.Root aria-label="Photos">...</FileUpload.Root>
 * </FileUploadConfigProvider>
 * @cckProvider
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export const FileUploadConfigProvider: ComponentConfigProvider<FileUploadConfig> = ConfigProvider;

/** Reads the config of the File upload root being rendered. @internal */
export const useFileUploadConfig: ComponentConfigTools<FileUploadConfig, 'multiple'>['useConfig'] = useConfig;
