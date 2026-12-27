'use client';

import { isValidElement, type MouseEvent, type ReactElement, type Ref } from 'react';
import { fileUploadAnatomy, getFileUploadProps } from '@cocokits/machines/file-upload';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { nonNativeButtonProps, useElementKind } from '../internal/button-kind';
import { composeEventHandlers } from '../internal/compose-event-handlers';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { useFileUploadContext, withoutReservedRender } from './file-upload-context';
import type { FileUploadPart, FileUploadRenderProps, FileUploadTriggerProps } from './file-upload.types';

/** The attributes that state the trigger; a consumer value can never replace them. */
const RESERVED = ['type', 'disabled', 'aria-disabled', 'data-disabled', 'data-readonly'];

function FileUploadTriggerImpl({
  render,
  nativeButton = true,
  ref,
  children,
  ...rest
}: FileUploadTriggerProps): ReactElement {
  const context = useFileUploadContext('FileUpload.Trigger');
  const themeAttrs = useThemeAttrs(fileUploadAnatomy).trigger;
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const mergedRef = useElementKind(
    'FileUpload.Trigger',
    nativeButton,
    useMergedRef<HTMLElement>(ref, elementRef, undefined),
  );
  const { register } = context;
  useIsomorphicLayoutEffect(() => register('trigger'), [register]);

  const machineProps = toReactProps(
    getFileUploadProps({ disabled: context.disabled, readOnly: context.readOnly }).trigger,
  );
  const props = mergeProps(
    {
      ...themeAttrs,
      ...(nativeButton
        ? machineProps
        : {
            ...withoutReserved(machineProps, ['type', 'disabled']),
            ...nonNativeButtonProps(),
            // Another element has no `disabled` attribute to say it and to stop the tab stop.
            ...(context.disabled && { 'aria-disabled': 'true', tabIndex: -1 }),
          }),
      ref: mergedRef,
    },
    {
      ...withoutReserved(rest, RESERVED),
      onClick: composeEventHandlers(rest.onClick, (event: MouseEvent<HTMLElement>) => {
        if (!event.defaultPrevented) context.open();
      }),
      children,
    },
  ) as unknown as FileUploadRenderProps;
  return renderElement<FileUploadRenderProps, undefined>(
    withoutReservedRender(render, RESERVED),
    'button',
    props,
    undefined,
  );
}

/**
 * Opens the file dialog of its `FileUpload.Root`. It renders a `<button type="button">`; render your Button with
 * `render`. A click, Enter or Space opens the dialog.
 *
 * @remarks
 * A disabled root makes the button natively disabled. A read-only root keeps the button focusable with
 * `aria-disabled="true"` and opens nothing. An element that is not a `<button>` also needs `nativeButton={false}`.
 *
 * @example
 * <FileUpload.Trigger render={<Button>Choose a file</Button>} />
 * @cckPart trigger
 * @param props - The FileUpload.Trigger props.
 * @returns The rendered button.
 */
export const FileUploadTrigger: FileUploadPart<FileUploadTriggerProps> = Object.assign(FileUploadTriggerImpl, {
  displayName: 'FileUpload.Trigger',
});
