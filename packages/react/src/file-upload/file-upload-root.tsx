'use client';

import {
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type ReactElement,
  type Ref,
} from 'react';
import { scheduleFocus } from '@cocokits/cdk/focus';
import {
  FILE_UPLOAD_NAME_WARNING,
  FILE_UPLOAD_NO_TRIGGER_WARNING,
  checkFiles,
  fileUploadAnatomy,
  getFileUploadProps,
  writeInputFiles,
  type FileUploadChangeReason,
  type FileUploadProps,
} from '@cocokits/machines/file-upload';
import { formFieldStateAttrs } from '@cocokits/machines/form-field';
import { toReactProps, useFormParticipation, useThemeAttrs } from '@cocokits/react-core';
import { composeEventHandlers } from '../internal/compose-event-handlers';
import { isDevelopment } from '../internal/dev';
import { FormFieldContext, useFormFieldContext } from '../internal/form-field-context';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderContainerRoot } from '../internal/render-container-root';
import { useControllableState } from '../internal/use-controllable-state';
import { useControlHandle } from '../internal/use-control-handle';
import { useControlClaim, useControlReport } from '../internal/use-field-control';
import { heardBlurProps, useFocusedFact } from '../internal/use-focused-fact';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { useFileUploadConfig } from './file-upload-config';
import {
  FileUploadContext,
  firstEnabledTrigger,
  withoutReservedRender,
  type FileUploadContextValue,
} from './file-upload-context';
import type {
  FileUploadChangeDetails,
  FileUploadPart,
  FileUploadRenderProps,
  FileUploadRootProps,
} from './file-upload.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = [...formFieldStateAttrs, 'role'];

const NO_FILES: readonly File[] = [];

const sameFiles = (a: readonly File[], b: readonly File[]): boolean =>
  a === b || (a.length === b.length && a.every((file, index) => file === b[index]));

function FileUploadRootImpl({
  value: valueProp,
  onValueChange,
  onReject,
  accept: acceptProp,
  multiple: multipleProp,
  maxFiles: maxFilesProp,
  maxSize: maxSizeProp,
  name,
  form,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  disabled,
  readOnly,
  required,
  invalid,
  pending,
  hidden,
  touched,
  dirty,
  submitted,
  render,
  ref,
  children,
  ...rest
}: FileUploadRootProps): ReactElement {
  const themeAttrs = useThemeAttrs(fileUploadAnatomy);
  const field = useFormFieldContext();
  const { accept, multiple, maxFiles, maxSize } = useFileUploadConfig({
    accept: acceptProp,
    multiple: multipleProp,
    maxFiles: maxFilesProp,
    maxSize: maxSizeProp,
  });
  const inputRef = useRef<HTMLInputElement | null>(null);
  const rootElement = useRef<HTMLElement | null>(null);
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const [files, setFiles] = useControllableState<readonly File[], FileUploadChangeDetails>({
    value: valueProp,
    defaultValue: NO_FILES,
    onChange: onValueChange,
    name: '<FileUpload.Root value>',
  });
  const [touchedState, setTouchedState] = useState(false);
  const [dirtyState, setDirtyState] = useState(false);
  // A blocked submit is a submit attempt that fires no `submit` event; only a reset clears it.
  const [blocked, setBlocked] = useState(false);
  const [, setSyncs] = useState(0);
  // The list the native input holds, so a commit writes it again only when it differs from the value.
  const written = useRef<readonly File[] | undefined>(NO_FILES);
  const counts = useRef({ trigger: 0, dropzone: 0 });
  const primary = useControlClaim(
    field,
    rootElement,
    'This group gets no generated id and no description from the field, and its state does not reach the field.',
    firstEnabledTrigger,
  );

  const clearFacts = (): void => {
    setTouchedState(false);
    setDirtyState(false);
    setBlocked(false);
  };
  const participation = useFormParticipation({
    elementRef: inputRef,
    getValue: () => inputRef.current?.value ?? '',
    onReset: (event) => {
      // The browser has emptied the input; the next commit writes the value into it again.
      written.current = undefined;
      clearFacts();
      if (files.length > 0) setFiles(NO_FILES, { reason: 'form-reset', event });
      setSyncs((count) => count + 1);
    },
  });

  const isSelfDisabled = disabled === true || participation.fieldsetDisabled;
  const [focused, setFocused] = useFocusedFact(field, isSelfDisabled, rootElement);

  const machineState: FileUploadProps = {
    value: files,
    accept,
    multiple,
    maxFiles,
    maxSize,
    id,
    name,
    form,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    disabled: isSelfDisabled,
    readOnly,
    required,
    invalid,
    pending,
    hidden,
    touched: touched ?? touchedState,
    dirty: dirty ?? dirtyState,
    submitted: submitted ?? (participation.submitted || blocked),
    focused,
  };
  const fieldContext = field
    ? { ids: primary ? field.ids : undefined, state: field.own, hasLabel: field.hasLabel }
    : undefined;
  const parts = getFileUploadProps(machineState, fieldContext);
  useControlReport(field, rootElement, primary, parts.control);

  // Every commit: the native input holds the value (a pick the parent refused, a write by the parent, a reset).
  useIsomorphicLayoutEffect(() => {
    const input = inputRef.current;
    if (input === null || (written.current !== undefined && sameFiles(files, written.current))) return;
    writeInputFiles(input, files);
    written.current = files;
  });

  const state = useRef({ files, accept, multiple, maxFiles, maxSize, onReject, setFiles, parts });
  useIsomorphicLayoutEffect(() => {
    state.current = { files, accept, multiple, maxFiles, maxSize, onReject, setFiles, parts };
  });

  const add = useCallback((incoming: readonly File[], reason: FileUploadChangeReason, event: Event): void => {
    const current = state.current;
    const input = inputRef.current;
    // A dialog answered after the root got locked: nothing changes, the input shows the value again.
    if (current.parts.control.disabled === true || current.parts.control.readOnly === true) {
      if (input !== null) writeInputFiles(input, current.files);
      written.current = current.files;
      return;
    }
    const result = checkFiles(incoming, { ...current, value: current.files });
    if (input !== null) {
      // The browser may have emptied the input (a cancel); a refused pick never stays in it.
      writeInputFiles(input, result.value);
      written.current = result.value;
    }
    if (result.value !== current.files) {
      setDirtyState(true);
      current.setFiles(result.value, { reason, event });
    }
    if (result.rejections.length > 0) current.onReject?.(result.rejections);
    // A render, so a value the parent refused is written back into the input.
    setSyncs((count) => count + 1);
  }, []);

  // A dialog closed without a choice: the input may be empty while the value holds files.
  useEffect(() => {
    const input = inputRef.current;
    if (input === null) return undefined;
    const restore = (): void => {
      writeInputFiles(input, state.current.files);
      written.current = state.current.files;
    };
    input.addEventListener('cancel', restore);
    return () => {
      input.removeEventListener('cancel', restore);
    };
  }, []);

  useEffect(() => {
    if (!isDevelopment()) return undefined;
    // After the Label of the field has registered and every part has mounted.
    const frame = requestAnimationFrame(() => {
      if (!state.current.parts.named) console.warn(FILE_UPLOAD_NAME_WARNING);
      if (counts.current.dropzone > 0 && counts.current.trigger === 0) console.warn(FILE_UPLOAD_NO_TRIGGER_WARNING);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, []);

  const isDisabled = useCallback(() => state.current.parts.control.disabled === true, []);
  const isReadOnly = useCallback(() => state.current.parts.control.readOnly === true, []);
  const getAccept = useCallback(() => state.current.accept, []);
  const open = useCallback(() => {
    if (!isDisabled() && !isReadOnly()) inputRef.current?.click();
  }, [isDisabled, isReadOnly]);
  const register = useCallback((part: 'trigger' | 'dropzone') => {
    counts.current[part] += 1;
    return () => {
      counts.current[part] -= 1;
    };
  }, []);
  const locked = parts.control.disabled === true;
  const fixed = parts.control.readOnly === true;
  const context = useMemo<FileUploadContextValue>(
    () => ({ disabled: locked, readOnly: fixed, open, add, isDisabled, isReadOnly, getAccept, register }),
    [locked, fixed, open, add, isDisabled, isReadOnly, getAccept, register],
  );

  const cancelFocus = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cancelFocus.current?.(), []);
  const focusTrigger = (options?: FocusOptions): void => {
    firstEnabledTrigger(rootElement.current)?.focus(options);
  };
  const onInvalid = (): void => {
    setBlocked(true);
    focusTrigger();
    // The browser focuses the invalid input right after the event, so the trigger takes the focus again after it.
    cancelFocus.current?.();
    if (rootElement.current !== null) {
      cancelFocus.current = scheduleFocus(rootElement.current.ownerDocument, () => {
        focusTrigger();
      });
    }
  };

  // Clears the facts the root tracks. The files stay, and nobody is told about a change.
  const reset = (): void => {
    clearFacts();
    participation.clearSubmitted();
  };
  const handleRef = useControlHandle({ focus: focusTrigger, reset });
  const ownRef = useMergedRef<HTMLElement>(rootElement, handleRef, undefined);
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, ownRef);
  const props = mergeProps(
    {
      ...themeAttrs.root,
      ...toReactProps(parts.root),
      ref: mergedRef,
      ...heardBlurProps,
      children: (
        // The parts belong to the root: only the root is the control of the field.
        <FormFieldContext.Provider value={null}>
          <FileUploadContext.Provider value={context}>
            {children}
            <input
              {...themeAttrs.input}
              {...toReactProps(parts.input)}
              ref={inputRef}
              onChange={(event) => {
                add([...(event.currentTarget.files ?? [])], 'pick', event.nativeEvent);
              }}
              onInvalid={onInvalid}
            />
          </FileUploadContext.Provider>
        </FormFieldContext.Provider>
      ),
    },
    {
      ...withoutReserved(rest, RESERVED),
      onFocus: composeEventHandlers(rest.onFocus, () => {
        setFocused(true);
      }),
      onBlur: composeEventHandlers(rest.onBlur, (event: FocusEvent<HTMLElement>) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setFocused(false);
        setTouchedState(true);
      }),
    },
  ) as unknown as FileUploadRenderProps;
  return renderContainerRoot<FileUploadRenderProps, undefined>(
    withoutReservedRender(render, RESERVED),
    props,
    undefined,
  );
}

/**
 * The root of a File upload. It renders a `<div role="group">` that holds the list of `File` objects, your
 * `FileUpload.Trigger` and `FileUpload.Dropzone` parts, and a native `<input type="file">` after them. The
 * component never sends a request: render the list from `value` and upload the files yourself.
 *
 * @remarks
 * Every pick and every drop goes through one check, in order: `accept`, `maxSize`, then `maxFiles`. A file that
 * breaks a rule is refused and reported to `onReject`, never added. Without `multiple` a pick replaces the file.
 *
 * Name the group. Inside a `FormField`, the `Label` of the field names it. Alone, give it `aria-label` or
 * `aria-labelledby`. In development, a root with no name warns, and so does a root with a dropzone but no trigger.
 *
 * Control the files with `value` and `onValueChange`, or let the root keep them. A form reset empties the list.
 *
 * @example
 * <FileUpload.Root aria-label="Attachments" multiple maxFiles={3} onReject={(items) => console.log(items)}>
 *   <FileUpload.Dropzone>
 *     Drop files here or <FileUpload.Trigger render={<Button>browse</Button>} />
 *   </FileUpload.Dropzone>
 * </FileUpload.Root>
 * @cckPart root
 * @param props - The FileUpload.Root props.
 * @returns The rendered root.
 */
export const FileUploadRoot: FileUploadPart<FileUploadRootProps> = Object.assign(FileUploadRootImpl, {
  displayName: 'FileUpload.Root',
});
