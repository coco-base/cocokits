'use client';

import { cloneElement, createContext, isValidElement, useContext, type Context } from 'react';
import { fileUploadAnatomy, type FileUploadChangeReason } from '@cocokits/machines/file-upload';

/** What the root gives its triggers and dropzones. Internal. */
export interface FileUploadContextValue {
  /** The resolved locks of the root; its parts compute their attributes from them. */
  readonly disabled: boolean;
  readonly readOnly: boolean;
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

/**
 * The element of a `render` prop without the attributes a part owns, so the element cannot replace a state fact.
 * Its classes, ref, handlers and other props stay. A render function is returned as it is: it gets the props.
 *
 * @param render - The author's `render` prop.
 * @param reserved - The attribute names the part renders.
 * @returns The `render` prop to hand to the render helper.
 */
export function withoutReservedRender<R>(render: R, reserved: readonly string[]): R {
  if (!isValidElement<object>(render)) return render;
  // The merge of the render helper skips an `undefined` value of the element, so the part's value wins.
  return cloneElement(render, Object.fromEntries(reserved.map((name) => [name, undefined]))) as R;
}

/**
 * The first trigger of a root that can take the focus. `data-disabled` leaves out a disabled one that is no native button.
 *
 * @param root - The root element.
 * @returns The trigger, or nothing when every trigger is disabled.
 */
export const firstEnabledTrigger = (root: Element | null): HTMLElement | null | undefined =>
  root?.querySelector<HTMLElement>(`.${fileUploadAnatomy.classes.trigger}:not(:disabled, [data-disabled])`);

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
