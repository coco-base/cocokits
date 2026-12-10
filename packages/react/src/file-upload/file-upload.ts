import { FileUploadDropzone } from './file-upload-dropzone';
import { FileUploadRoot } from './file-upload-root';
import { FileUploadTrigger } from './file-upload-trigger';
import type {
  FileUploadDropzoneProps,
  FileUploadPart,
  FileUploadRootProps,
  FileUploadTriggerProps,
} from './file-upload.types';

/** The shape of the {@link FileUpload} namespace. */
interface FileUploadNamespace {
  readonly Root: FileUploadPart<FileUploadRootProps>;
  readonly Trigger: FileUploadPart<FileUploadTriggerProps>;
  readonly Dropzone: FileUploadPart<FileUploadDropzoneProps>;
}

/**
 * The File upload parts as a namespace: `FileUpload.Root`, `FileUpload.Trigger` and `FileUpload.Dropzone`. Lets a
 * user choose files with a button or by dropping them on an area; the app renders the list and does the upload.
 */
export const FileUpload: FileUploadNamespace = {
  Root: FileUploadRoot,
  Trigger: FileUploadTrigger,
  Dropzone: FileUploadDropzone,
};
