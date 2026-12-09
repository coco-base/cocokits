import { inject, type ComputedRef, type InjectionKey } from 'vue';
import type { FileUploadParts } from '@cocokits/machines/file-upload';

/** What a FileUploadRoot gives its triggers and dropzones. */
export interface FileUploadContextValue {
  /** The props of the trigger and dropzone parts. */
  readonly parts: ComputedRef<FileUploadParts>;
  /** The `accept` now in force (the config applied). */
  readonly accept: ComputedRef<string | undefined>;
  /** Whether the user cannot change the value: the trigger opens nothing and a dropzone takes nothing. */
  readonly locked: ComputedRef<boolean>;
  /** Opens the file dialog of the native input. */
  readonly openDialog: () => void;
  /** Checks incoming files, adds the passing ones to the value and reports. */
  readonly addFiles: (files: readonly File[]) => void;
  /** Props of a dropzone that follows a drag of its own. */
  readonly dropzoneProps: (dragging: boolean, dragReject: boolean) => FileUploadParts['dropzone'];
}

/** Injection key of the File upload context. Not exported from any entry point. */
export const FILE_UPLOAD_KEY: InjectionKey<FileUploadContextValue> = Symbol('cck-file-upload');

/**
 * The context of the nearest FileUploadRoot.
 *
 * @param part - The name of the calling part, for the error.
 * @returns The context.
 * @throws When the part is used outside a FileUploadRoot.
 */
export function useFileUploadContext(part: string): FileUploadContextValue {
  const context = inject(FILE_UPLOAD_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <FileUploadRoot>.`);
  return context;
}
