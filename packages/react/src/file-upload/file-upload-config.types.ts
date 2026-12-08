import type { FileUploadRootProps } from './file-upload.types';

/**
 * The config of the File upload: the defaults that every File upload below a provider takes for the props it does
 * not set. The keys mean the same as the props of the root.
 */
export type FileUploadConfig = Pick<FileUploadRootProps, 'accept' | 'multiple' | 'maxFiles' | 'maxSize'>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every File upload, as the app-wide `fileUpload` key. */
    readonly fileUpload?: FileUploadConfig | undefined;
  }
}
