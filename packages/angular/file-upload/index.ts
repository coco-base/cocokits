import { CckFileUpload } from './file-upload';
import { CckFileUploadDropzone } from './file-upload-dropzone';
import { CckFileUploadTrigger } from './file-upload-trigger';

export { CckFileUpload } from './file-upload';
export type {
  FileUploadChangeDetails,
  FileUploadChangeReason,
  FileUploadRejectReason,
  FileUploadRejection,
} from './file-upload';
export { CckFileUploadTrigger } from './file-upload-trigger';
export { CckFileUploadDropzone } from './file-upload-dropzone';
export { CCK_FILE_UPLOAD_CONFIG, provideCckFileUploadConfig } from './file-upload-config';
export type { CckFileUploadConfig } from './file-upload-config';

/**
 * Everything you need to write a File upload in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckFileUploadImports]
 */
export const CckFileUploadImports = [CckFileUpload, CckFileUploadTrigger, CckFileUploadDropzone] as const;
