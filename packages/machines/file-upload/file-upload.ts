import { dataAttr, visuallyHiddenStyle } from '@cocokits/utils';
import {
  getFormFieldControlProps,
  getFormFieldFactAttrs,
  groupLabelledBy,
  resolveFormFieldState,
  type FormFieldControlContext,
} from '../form-field';
import { acceptTokens, acceptsFile } from './file-accept';
import { fileUploadAnatomy } from './file-upload.anatomy';
import type {
  FileUploadCheckResult,
  FileUploadCheckState,
  FileUploadParts,
  FileUploadProps,
  FileUploadRejectReason,
  FileUploadRejection,
} from './file-upload.types';

/** The development warning for a root that nothing names. */
export const FILE_UPLOAD_NAME_WARNING =
  'CocoKits: a file upload has no name. Put it in a form field with a Label, or give it aria-label or aria-labelledby.';

/** The development warning for a root that has a dropzone but no trigger: no keyboard path and no single-pointer path. */
export const FILE_UPLOAD_NO_TRIGGER_WARNING =
  'CocoKits: a file upload has a dropzone but no trigger. Add a trigger (a Button) so keyboard and touch users can choose files.';

/** The built-in defaults of the config: one file at a time, no limit. Config levels are merged over it. */
export const FILE_UPLOAD_CONFIG_DEFAULTS = { multiple: false } as const;

/** `current` itself when `next` holds the same files in the same order, so no change is reported. */
function keepUnchanged(current: readonly File[], next: readonly File[]): readonly File[] {
  return next.length === current.length && next.every((file, index) => file === current[index]) ? current : next;
}

/**
 * Checks incoming files against `accept`, `maxSize` and `maxFiles` and adds the passing ones to the value. Pure:
 * it never changes the list it gets. Files are checked in order. A file gets `type` when `accept` is set and no
 * token matches, `size` when it is larger than `maxSize`, and, if it passes both, `count` when no place is left
 * (1 place without `multiple`; with it `maxFiles` minus the files already in the value). Without `multiple` the
 * first passing file replaces the value; with it the passing files follow the current ones.
 * A result that holds the same files in the same order is the current list itself.
 *
 * @param incoming - The files of a pick or a drop. An empty list changes nothing.
 * @param state - The current value and the limits.
 * @returns The new value (the same list when nothing changed) and the refused files with their reasons.
 */
export function checkFiles(incoming: readonly File[], state: FileUploadCheckState = {}): FileUploadCheckResult {
  const current = state.value ?? [];
  const tokens = acceptTokens(state.accept);
  const multiple = state.multiple === true;
  const places = multiple ? Math.max(0, (state.maxFiles ?? Infinity) - current.length) : 1;
  const passed: File[] = [];
  const rejections: FileUploadRejection[] = [];
  for (const file of incoming) {
    const reasons: FileUploadRejectReason[] = [];
    if (!acceptsFile(tokens, file.name, file.type)) reasons.push('type');
    if (state.maxSize !== undefined && file.size > state.maxSize) reasons.push('size');
    if (reasons.length === 0 && passed.length >= places) reasons.push('count');
    if (reasons.length > 0) rejections.push({ file, reasons });
    else passed.push(file);
  }
  if (passed.length === 0) return { value: current, rejections };
  return { value: keepUnchanged(current, multiple ? [...current, ...passed] : passed), rejections };
}

/**
 * Writes a list of files into a native file input, so `FormData`, `required` and a form reset follow the value.
 * The write fires no event. Browser only: it needs `DataTransfer`.
 *
 * @param input - The native file input.
 * @param files - The files to hold; an empty list empties the input.
 */
export function writeInputFiles(input: Pick<HTMLInputElement, 'files'>, files: readonly File[]): void {
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  input.files = transfer.files;
}

const nonEmpty = (value: string | undefined): string | undefined => (value === '' ? undefined : value);

/**
 * Computes the props of every File upload part and the state it reports to its field. Pure: no DOM, same result
 * on the server and the client. The ten facts go to the root; `name`, `form`, `required`, `disabled`, `multiple`
 * and `accept` go to the native input. The root is the labeled element of its field: it reports `group`, and its
 * `aria-labelledby` is the Label of the field unless the author named it. Required with an empty value is invalid.
 *
 * @param state - The author's props, the tracked facts and the drag state of one dropzone.
 * @param field - What the enclosing FormField gives the root; leave it out outside a field.
 * @returns The props of the four parts, whether the root is named and the control state.
 */
export function getFileUploadProps(state: FileUploadProps, field?: FormFieldControlContext): FileUploadParts {
  const filled = (state.value ?? []).length > 0;
  const { root: control, control: reported } = getFormFieldControlProps({ ...state, filled }, field);
  const { id, name, disabled, readonly, required, 'aria-describedby': described } = control;
  const invalid = reported.invalid === true || (reported.required === true && !filled);
  const ariaLabelledBy = groupLabelledBy(state, field);
  const ariaLabel = nonEmpty(state.ariaLabel);
  const { classes } = fileUploadAnatomy;
  const disabledAttr = dataAttr(disabled);
  const readonlyAttr = dataAttr(readonly);
  const locked = disabled === true || readonly === true;
  return {
    root: {
      class: classes.root,
      role: 'group',
      ...getFormFieldFactAttrs(resolveFormFieldState(field?.state, { ...state, filled })),
      id,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': described,
      'data-invalid': dataAttr(invalid),
    },
    input: {
      class: classes.input,
      type: 'file',
      tabindex: -1,
      'aria-hidden': 'true',
      style: visuallyHiddenStyle,
      name,
      form: nonEmpty(state.form),
      required,
      disabled,
      multiple: state.multiple === true ? true : undefined,
      accept: nonEmpty(state.accept),
    },
    trigger: {
      class: classes.trigger,
      type: 'button',
      disabled,
      'aria-disabled': readonly && !disabled ? 'true' : undefined,
      'data-disabled': disabledAttr,
      'data-readonly': readonlyAttr,
    },
    dropzone: {
      class: classes.dropzone,
      'data-dragging': dataAttr(!locked && state.dragging),
      'data-drag-reject': dataAttr(!locked && state.dragReject),
      'data-disabled': disabledAttr,
      'data-readonly': readonlyAttr,
    },
    named: ariaLabel !== undefined || ariaLabelledBy !== undefined,
    control: { ...reported, invalid, group: true },
  };
}
