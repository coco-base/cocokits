'use client';

import { isValidElement, useEffect, useRef, useState, type DragEvent, type ReactElement, type Ref } from 'react';
import {
  createFileDropzone,
  fileUploadAnatomy,
  getFileUploadProps,
  type FileDropzoneDragState,
} from '@cocokits/machines/file-upload';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { composeEventHandlers } from '../internal/compose-event-handlers';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { useFileUploadContext, withoutReservedRender } from './file-upload-context';
import type { FileUploadDropzoneProps, FileUploadPart, FileUploadRenderProps } from './file-upload.types';

/** The attributes that state the dropzone; a consumer value can never replace them. */
const RESERVED = ['data-dragging', 'data-drag-reject', 'data-disabled', 'data-readonly'];

const IDLE: FileDropzoneDragState = { dragging: false, rejected: false };

/** The files of a drop the zone takes, until the consumer's handlers have run. */
interface HeldDrop {
  readonly files: readonly File[];
  vetoed: boolean;
}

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
  // The machine listens on the element, so it answers a drop before React runs the consumer's `onDrop`.
  const [held] = useState(() => new WeakMap<Event, HeldDrop>());
  useEffect(() => {
    const element = internalRef.current;
    if (element === null) return undefined;
    const dropzone = createFileDropzone(element, {
      isDisabled: () => latest.current.isDisabled(),
      isReadOnly: () => latest.current.isReadOnly(),
      getAccept: () => latest.current.getAccept(),
      onDragChange: setDrag,
      onDrop: (files, event) => {
        const drop: HeldDrop = { files, vetoed: false };
        held.set(event, drop);
        // The machine prevented the default already, so a later call is the consumer's veto.
        event.preventDefault = () => {
          drop.vetoed = true;
        };
      },
    });
    return () => {
      dropzone.destroy();
    };
  }, [held]);

  const facts = getFileUploadProps({
    disabled: context.disabled,
    readOnly: context.readOnly,
    dragging: drag.dragging,
    dragReject: drag.rejected,
  }).dropzone;
  const props = mergeProps(
    { ...themeAttrs, ...toReactProps(facts), ref: mergedRef },
    {
      ...withoutReserved(rest, RESERVED),
      // Composed after the consumer's `onDrop`, also the one of a `render` element.
      onDrop: composeEventHandlers(rest.onDrop, (event: DragEvent<HTMLElement>) => {
        const drop = held.get(event.nativeEvent);
        if (drop !== undefined && !drop.vetoed) context.add(drop.files, 'drop', event.nativeEvent);
      }),
      children,
    },
  ) as unknown as FileUploadRenderProps;
  return renderElement<FileUploadRenderProps, undefined>(
    withoutReservedRender(render, RESERVED),
    'div',
    props,
    undefined,
  );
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
