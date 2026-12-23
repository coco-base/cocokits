import type { FormFieldControlProps, FormFieldControlState } from '../form-field';

/**
 * Why a file was refused. A file that breaks `type` or `size` is never also refused for `count`.
 *
 * @cckValue type - `accept` is set and no token matches the file.
 * @cckValue size - The file is larger than `maxSize`.
 * @cckValue count - The file fits, but no place is left (`multiple` is off, or `maxFiles` is reached).
 */
export type FileUploadRejectReason = 'type' | 'size' | 'count';

/** A refused file with every reason it got, in the order `type`, `size`, `count`. */
export interface FileUploadRejection {
  /** The refused file. */
  readonly file: File;
  /** Why it was refused; never empty. */
  readonly reasons: readonly FileUploadRejectReason[];
}

/**
 * Why the value changed. The component reports only its own changes; a value the parent sets reports nothing.
 *
 * @cckValue pick - The user chose files in the dialog.
 * @cckValue drop - The user dropped files on a dropzone.
 * @cckValue form-reset - The form was reset.
 */
export type FileUploadChangeReason = 'pick' | 'drop' | 'form-reset';

/** The limits `checkFiles` applies, and the value it adds to. */
export interface FileUploadCheckState {
  /** The files the root holds. @defaultValue [] */
  readonly value?: readonly File[] | undefined;
  /** The native `accept` format, for example `image/*,.pdf`. No `accept` lets every type pass. */
  readonly accept?: string | undefined;
  /** More than one file. Off: a pick replaces the value. @defaultValue false */
  readonly multiple?: boolean | undefined;
  /** The most files the value may hold; used with `multiple`. No limit when left out. */
  readonly maxFiles?: number | undefined;
  /** The largest file in bytes. No limit when left out. */
  readonly maxSize?: number | undefined;
}

/** What `checkFiles` returns. */
export interface FileUploadCheckResult {
  /** The new value; the same list when its files did not change (compare by reference to know whether to report). */
  readonly value: readonly File[];
  /** The refused files, in the order they came; empty when every file passed. */
  readonly rejections: readonly FileUploadRejection[];
}

/**
 * Inputs of `getFileUploadProps`: the shared control props (see {@link FormFieldControlProps}) plus the value,
 * the limits and the native input attributes. A missing fact is `false`.
 */
export interface FileUploadProps extends Omit<FormFieldControlProps, 'filled'>, FileUploadCheckState {
  /** The `form` attribute of the native input. */
  readonly form?: string | undefined;
  /** The author's `aria-label`. It names the group when no Label does. */
  readonly ariaLabel?: string | undefined;
  /** The id (or ids) of the element that names the group. It wins over the Label of the field. */
  readonly ariaLabelledBy?: string | undefined;
  /** A drag that carries files is over the dropzone (from `createFileDropzone`). Ignored while disabled or read-only. */
  readonly dragging?: boolean | undefined;
  /** During that drag, it is certain that no dragged file fits `accept`. */
  readonly dragReject?: boolean | undefined;
}

/** Props of the root part. Absent keys are `undefined`. */
export interface FileUploadRootProps {
  /** The `cck-file-upload` block class. */
  readonly class: string;
  /** Always `'group'`. */
  readonly role: 'group';
  /** The author's id, or the control id inside a field. */
  readonly id?: string | undefined;
  /** The author's label. */
  readonly 'aria-label'?: string | undefined;
  /** The author's ids, else the id of the Label of the field. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The author's ids first, then the hint ids, then the error ids. */
  readonly 'aria-describedby'?: string | undefined;
  /** Native `hidden`, present while the control is hidden. */
  readonly hidden?: true | undefined;
  /** Present (empty) while disabled, by the root or by its field. */
  readonly 'data-disabled'?: '' | undefined;
  /** Present (empty) while read-only. */
  readonly 'data-readonly'?: '' | undefined;
  /** Present (empty) while required. */
  readonly 'data-required'?: '' | undefined;
  /** Present (empty) while invalid: the `invalid` fact, or required with an empty value. */
  readonly 'data-invalid'?: '' | undefined;
  /** Present (empty) while an asynchronous validator runs. */
  readonly 'data-pending'?: '' | undefined;
  /** Present (empty) after the focus left the root. */
  readonly 'data-touched'?: '' | undefined;
  /** Present (empty) after the first change of the value. */
  readonly 'data-dirty'?: '' | undefined;
  /** Present (empty) after a submit attempt of the form. */
  readonly 'data-submitted'?: '' | undefined;
  /** Present (empty) while the focus is inside the root. */
  readonly 'data-focused'?: '' | undefined;
  /** Present (empty) while the value holds a file. */
  readonly 'data-filled'?: '' | undefined;
}

/** Props of the native file input part. Absent keys are `undefined`. */
export interface FileUploadInputProps {
  /** The `cck-file-upload__input` class. */
  readonly class: string;
  /** Always `'file'`. */
  readonly type: 'file';
  /** Always `-1`: the trigger is the only way in. */
  readonly tabindex: -1;
  /** Always `'true'`. */
  readonly 'aria-hidden': 'true';
  /** The visually hidden style (`visuallyHiddenStyle`). */
  readonly style: Readonly<Record<string, string>>;
  /** The effective `name`. */
  readonly name?: string | undefined;
  /** The `form` attribute. */
  readonly form?: string | undefined;
  /** Native `required`. */
  readonly required?: true | undefined;
  /** Native `disabled`. */
  readonly disabled?: true | undefined;
  /** Native `multiple`. */
  readonly multiple?: true | undefined;
  /** The native `accept`. */
  readonly accept?: string | undefined;
}

/** Props of the trigger part. Absent keys are `undefined`. */
export interface FileUploadTriggerProps {
  /** The `cck-file-upload__trigger` class. */
  readonly class: string;
  /** Always `'button'`. */
  readonly type: 'button';
  /** Native `disabled`: the root is disabled. */
  readonly disabled?: true | undefined;
  /** `'true'` while the root is read-only (and not disabled): the trigger keeps the focus and opens nothing. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** Present (empty) while the root is disabled. */
  readonly 'data-disabled'?: '' | undefined;
  /** Present (empty) while the root is read-only. */
  readonly 'data-readonly'?: '' | undefined;
}

/** Props of the dropzone part. Absent keys are `undefined`. */
export interface FileUploadDropzoneProps {
  /** The `cck-file-upload__dropzone` class. */
  readonly class: string;
  /** Present (empty) while a drag that carries files is over the zone. */
  readonly 'data-dragging'?: '' | undefined;
  /** Present (empty) while that drag is certain to carry no file that fits `accept`. */
  readonly 'data-drag-reject'?: '' | undefined;
  /** Present (empty) while the root is disabled. */
  readonly 'data-disabled'?: '' | undefined;
  /** Present (empty) while the root is read-only. */
  readonly 'data-readonly'?: '' | undefined;
}

/** What `getFileUploadProps` returns. */
export interface FileUploadParts {
  /** The root props. */
  readonly root: FileUploadRootProps;
  /** The native input props. */
  readonly input: FileUploadInputProps;
  /** The props of every trigger. */
  readonly trigger: FileUploadTriggerProps;
  /** The props of every dropzone; the drag attributes come from the `dragging` and `dragReject` inputs. */
  readonly dropzone: FileUploadDropzoneProps;
  /** Whether the group has an accessible name: `aria-label`, `aria-labelledby` or a Label. Warn in development while `false`. */
  readonly named: boolean;
  /** What the root reports to its FormField: the effective id and facts, `filled` = the value holds a file, and `group`. */
  readonly control: FormFieldControlState;
}

/** What `createFileDropzone` reports after each change of the drag. */
export interface FileDropzoneDragState {
  /** A drag that carries files is over the zone. */
  readonly dragging: boolean;
  /** During that drag, it is certain that no dragged file fits `accept`. */
  readonly rejected: boolean;
}

/** Options of `createFileDropzone`. Each reader is called at the time of the event, so the adapter passes its current state. */
export interface FileDropzoneOptions {
  /** Whether the root is disabled. */
  readonly isDisabled: () => boolean;
  /** Whether the root is read-only. */
  readonly isReadOnly: () => boolean;
  /** The current `accept`. */
  readonly getAccept: () => string | undefined;
  /**
   * Called when `dragging` or `rejected` changes. Never reports a drag while disabled or read-only; a zone that
   * gets locked during a drag reports both `false` at the next drag event.
   */
  readonly onDragChange: (state: FileDropzoneDragState) => void;
  /**
   * Called with the dropped files of an enabled dropzone (every file, unchecked), in drop order. Not called
   * for a `drop` that was already default prevented.
   */
  readonly onDrop: (files: readonly File[], event: DragEvent) => void;
}

/** The part of an element `createFileDropzone` needs. */
export type FileDropzoneTarget = Pick<HTMLElement, 'addEventListener' | 'removeEventListener'>;
