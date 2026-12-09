'use client';

import { isValidElement, useEffect, useRef, useState, type ReactElement, type Ref } from 'react';
import { createFileDropzone, fileUploadAnatomy, type FileDropzoneDragState } from '@cocokits/machines/file-upload';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { useFileUploadContext } from './file-upload-context';
import type { FileUploadDropzoneProps, FileUploadPart, FileUploadRenderProps } from './file-upload.types';

/** The attributes that state the dropzone; a consumer value can never replace them. */
const RESERVED = ['data-dragging', 'data-drag-reject', 'data-disabled', 'data-readonly'];

const IDLE: FileDropzoneDragState = { dragging: false, rejected: false };

function FileUploadDropzoneImpl({ render, ref, children, ...rest }: FileUploadDropzoneProps): ReactElement {
  const context = useFileUploadContext('FileUpload.Dropzone');
  const themeAttrs = useThemeAttrs(fileUploadAnatomy).dropzone;
  const internalRef = useRef<HTMLElement | null>(null);
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, internalRef);
  const [drag, setDrag] = useState(IDLE);
  const { register } = context;
  useIsomorphicLayoutEffect(() => register('dropzone'), [register]);

  // Read by the listeners, which are made once.
  const latest = useRef(context);
  useIsomorphicLayoutEffect(() => {
    latest.current = context;
  });
  useEffect(() => {
    const element = internalRef.current;
    if (element === null) return undefined;
    const dropzone = createFileDropzone(element, {
      isDisabled: () => latest.current.isDisabled(),
      isReadOnly: () => latest.current.isReadOnly(),
      getAccept: () => latest.current.getAccept(),
      onDragChange: setDrag,
      onDrop: (files, event) => {
        latest.current.add(files, 'drop', event);
      },
    });
    return () => {
      dropzone.destroy();
    };
  }, []);

  const props = mergeProps(
    { ...themeAttrs, ...toReactProps(context.getDropzone(drag)), ref: mergedRef },
    { ...withoutReserved(rest, RESERVED), children },
  ) as unknown as FileUploadRenderProps;
  return renderElement<FileUploadRenderProps, undefined>(render, 'div', props, undefined);
}

/**
 * An area that takes dropped files. It renders a `<div>` with no role, and it is not focusable. Put a
 * `FileUpload.Trigger` inside it: the button is the way to choose files without dragging.
 *
 * @remarks
 * A drag that carries files over it sets `data-dragging`, and `data-drag-reject` when it is certain that no dragged
 * file fits `accept`. Drops go through the check of the root.
 *
 * @example
 * <FileUpload.Dropzone>
 *   Drop files here or <FileUpload.Trigger render={<Button>browse</Button>} />
 * </FileUpload.Dropzone>
 * @cckPart dropzone
 * @param props - The FileUpload.Dropzone props.
 * @returns The rendered element.
 */
export const FileUploadDropzone: FileUploadPart<FileUploadDropzoneProps> = Object.assign(FileUploadDropzoneImpl, {
  displayName: 'FileUpload.Dropzone',
});
