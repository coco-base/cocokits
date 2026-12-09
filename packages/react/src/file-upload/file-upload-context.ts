'use client';

import { createContext, useContext, type Context } from 'react';
import type {
  FileDropzoneDragState,
  FileUploadChangeReason,
  FileUploadDropzoneProps as DropzoneFacts,
  FileUploadTriggerProps as TriggerFacts,
} from '@cocokits/machines/file-upload';

/** What the root gives its triggers and dropzones. Internal. */
export interface FileUploadContextValue {
  /** The attributes every trigger renders (native `disabled`, `aria-disabled`, the `data-*` facts). */
  readonly trigger: TriggerFacts;
  /** The attributes of a dropzone for the drag state it reports. */
  readonly getDropzone: (drag: FileDropzoneDragState) => DropzoneFacts;
  /** Opens the file dialog of the root; does nothing while the root is read-only or disabled. */
  readonly open: () => void;
  /** Adds the files of a drop through the one rule of the root. */
  readonly add: (files: readonly File[], reason: FileUploadChangeReason, event: Event) => void;
  /** Readers of the current state for the dropzone listeners. */
  readonly isDisabled: () => boolean;
  readonly isReadOnly: () => boolean;
  readonly getAccept: () => string | undefined;
  /** Counts a mounted trigger or dropzone, for the development warning; returns the function that undoes it. */
  readonly register: (part: 'trigger' | 'dropzone') => () => void;
}

/** The context of the root. */
export const FileUploadContext: Context<FileUploadContextValue | null> = createContext<FileUploadContextValue | null>(
  null,
);

/**
 * Reads the root's context.
 *
 * @param part - The part that asks, for the error message, such as `FileUpload.Trigger`.
 * @returns The context.
 * @throws When the part is not inside a `FileUpload.Root`.
 */
export function useFileUploadContext(part: string): FileUploadContextValue {
  const context = useContext(FileUploadContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <FileUpload.Root>.`);
  return context;
}
