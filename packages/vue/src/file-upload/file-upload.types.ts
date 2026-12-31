import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type {
  FileUploadChangeReason,
  FileUploadRejectReason,
  FileUploadRejection,
} from '@cocokits/machines/file-upload';

export type { FileUploadChangeReason, FileUploadRejectReason, FileUploadRejection };

/**
 * A control that lets the user choose files with a button or by dropping them on an area. The root holds the native
 * `input type="file"` and checks every file against `accept`, `maxSize` and `maxFiles`. Bind the files with `v-model`;
 * the component never sends a request, so you show the list and upload.
 *
 * @remarks
 * Put a `FileUploadTrigger` (your Button) and, if you like, a `FileUploadDropzone` inside the root. The root renders
 * a `<div>` with `role="group"`. Name it: inside a FormField the Label of the field names it, alone give it
 * `aria-label` or `aria-labelledby`. In development the root warns when nothing names it, and when it has a dropzone
 * but no trigger.
 *
 * A file that fails a check is never in the value and never makes the control invalid: listen for `reject`
 * and show your own message. `required` blocks a submit while the list is empty. A reset of the form empties the value.
 *
 * @example
 * <FileUploadRoot v-model="files" name="photos" aria-label="Photos" accept="image/*" multiple>
 *   <FileUploadDropzone>
 *     Drop photos here
 *     <FileUploadTrigger as-child><Button>Choose photos</Button></FileUploadTrigger>
 *   </FileUploadDropzone>
 * </FileUploadRoot>
 *
 * @cckPart root
 */
export interface FileUploadRootProps {
  /**
   * The chosen files, bound with `v-model`. When not set, the root keeps its own list, which starts empty.
   *
   * When you set it from code (remove one file, clear), the root writes it into the native input and reports
   * nothing. `accept`, `maxSize` and `maxFiles` do not check it.
   *
   * @cckSemantic file-upload.value
   * @cckParity Bound with `v-model`.
   * @defaultValue []
   */
  readonly modelValue?: readonly File[] | undefined;
  /**
   * The modifiers of `v-model`. The framework fills it. The component declares it so the modifiers do not reach the
   * DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The native `accept` format, for example `"image/*,.pdf"`. The browser's dialog takes it as a hint, so the root
   * checks every file itself.
   *
   * A token is trimmed and compared without case. `.ext` matches the end of the file name, `type/*` a MIME type that
   * starts with `type/`, and any other token the whole MIME type. When not set, the config decides, then every type
   * passes.
   *
   * @cckSemantic file-upload.accept
   */
  readonly accept?: string | undefined;
  /**
   * Whether the user can choose more than one file. Off, a pick replaces the value; on, the files are added after the
   * current ones. When not set, the config decides, then `false`.
   *
   * @cckSemantic file-upload.multiple
   * @defaultValue false
   */
  readonly multiple?: boolean | undefined;
  /**
   * The most files the value may hold, used with `multiple`. A file that finds no place is refused with `count`. When
   * not set, the config decides, then there is no limit.
   *
   * @cckSemantic file-upload.maxFiles
   */
  readonly maxFiles?: number | undefined;
  /**
   * The largest file in bytes. A larger file is refused with `size`. When not set, the config decides, then there is
   * no limit.
   *
   * @cckSemantic file-upload.maxSize
   */
  readonly maxSize?: number | undefined;
  /**
   * The name under which the form submits the files. It is the `name` of the native input. When not set, the input
   * has no name.
   *
   * @cckSemantic file-upload.name
   * @cckParity A native attribute of the file input.
   * @defaultValue ''
   */
  readonly name?: string | undefined;
  /**
   * The id of the form the input belongs to, when it is not the form around the root. It is the `form` attribute of
   * the native input. When not set, the form around the root owns the input.
   *
   * @cckSemantic file-upload.form
   * @cckParity A native attribute of the file input.
   */
  readonly form?: string | undefined;
  /**
   * The `id` of the root. When not set, the root takes the id the FormField generated, and has none outside a field.
   *
   * @cckSemantic *.id
   */
  readonly id?: string | undefined;
  /**
   * The `aria-label` of the group, for a root with no Label. When not set, the Label of the field or `ariaLabelledby`
   * names it.
   *
   * @cckSemantic *.ariaLabel
   * @remarks Write it as `aria-label` in a template. The prop is its camel-case form.
   */
  readonly ariaLabel?: string | undefined;
  /**
   * The ids of the elements that name the group. It wins over the Label of the field. When not set, the Label of the
   * field or `ariaLabel` names it.
   *
   * @cckSemantic *.ariaLabelledBy
   * @remarks Write it as `aria-labelledby` in a template. The prop is its camel-case form.
   */
  readonly ariaLabelledby?: string | undefined;
  /**
   * The ids of the elements that describe the group. Inside a FormField, the ids of its hints and then of its errors
   * come after them. When not set, only the field describes it.
   *
   * @cckSemantic *.ariaDescribedBy
   * @remarks Write it as `aria-describedby` in a template. The prop is its camel-case form.
   */
  readonly ariaDescribedby?: string | undefined;
  /**
   * Whether the control is disabled. The native input and every trigger are natively disabled, and a dropzone takes
   * nothing. A disabled `fieldset` around it and the `disabled` of the field disable it too.
   *
   * @remarks The root, the triggers and the dropzones get `data-disabled`.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the control is read-only. A trigger keeps the focus, has `aria-disabled="true"` and opens nothing; a
   * dropzone takes nothing.
   *
   * @cckSemantic file-upload.readOnly
   * @cckParity Spelled as the native `readonly` attribute.
   * @defaultValue false
   */
  readonly readonly?: boolean | undefined;
  /**
   * Whether files are required. A submit is blocked while the list is empty (the native input is `required`).
   *
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid, for example required and empty. The root shows the invalid state as soon as it
   * is; a FormField shows its error after the control is touched or submitted. A refused file does not make it invalid.
   *
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an asynchronous validator is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the root is hidden. It sets the native `hidden` attribute.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   * @defaultValue false
   */
  readonly hidden?: boolean | undefined;
  /** Whether the user left the root. When not set, the root sets it after the focus first leaves it. */
  readonly touched?: boolean | undefined;
  /** Whether the user picked or dropped files. When not set, the root sets it after the first change of the value. */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user tried to submit the form of the root. Bind it to the submit state of your forms library. When
   * not set, a `submit` event of the form sets it, and a reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * The tag or component to render in place of the `<div>`. The root keeps its role, state and handlers. It is
   * ignored with `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   * @defaultValue 'div'
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the root merges onto the one child of the default slot, instead of rendering a `<div>`. The native input
   * is put after the content of the child.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/** The events of the FileUploadRoot. */
export interface FileUploadRootEmits {
  /**
   * Emits the new files for `v-model` after a pick or a drop that changes the value, and after a form reset that
   * changes it. It is the only change event and carries the files only. It never fires when your code sets the value.
   *
   * @example
   * <FileUploadRoot v-model="files" aria-label="Photos" />
   *
   * @cckSemantic file-upload.valueChange
   * @cckParity The `update:modelValue` event is the only change event; it carries the value only.
   */
  'update:modelValue': [value: File[]];
  /**
   * Emits after a pick or a drop when a file was refused, with each refused file and its reasons (`type`, `size`,
   * `count`). It comes after `update:modelValue`. It never fires for a value your code sets.
   *
   * @example
   * <FileUploadRoot v-model="files" aria-label="Photos" :max-size="1_000_000" @reject="(list) => (refused = list)" />
   *
   * @cckSemantic file-upload.reject
   */
  reject: [rejections: readonly FileUploadRejection[]];
  /**
   * Emits once when the focus leaves the root, not while it moves between its triggers. Vue's own `blur` does not
   * bubble, so `@blur` on this component would otherwise never fire. It carries the `focusout` event.
   *
   * @example
   * <FileUploadRoot v-model="files" aria-label="Photos" @blur="onLeave" />
   *
   * @cckSemantic none
   * @cckParity The native `focusout` bubbles; this event reports it once, when the focus leaves.
   */
  blur: [event: FocusEvent];
}

/**
 * The part that opens the file dialog. It renders a native `<button type="button">`; compose your Button with `asChild`.
 * A click, Enter or Space opens the dialog of the root.
 *
 * @remarks
 * A disabled root disables it; a read-only root gives it `aria-disabled="true"` and it opens nothing.
 *
 * @example
 * <FileUploadTrigger>Choose a file</FileUploadTrigger>
 *
 * @cckPart trigger
 */
export interface FileUploadTriggerProps {
  /**
   * The tag or component to render in place of the `<button>`. It is ignored with `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   * @defaultValue 'button'
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the trigger merges onto the one child of the default slot, for example your Button.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The area that takes dropped files. It renders a `<div>` with no role; it is not focusable, so give keyboard and
 * touch users a `FileUploadTrigger` too.
 *
 * @remarks
 * It shows a drag as `data-dragging` and, when no dragged file fits `accept`, `data-drag-reject`. A click on it
 * does nothing.
 *
 * @example
 * <FileUploadDropzone>Drop files here <FileUploadTrigger>or browse</FileUploadTrigger></FileUploadDropzone>
 *
 * @cckPart dropzone
 */
export interface FileUploadDropzoneProps {
  /**
   * The tag or component to render in place of the `<div>`. It is ignored with `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   * @defaultValue 'div'
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the dropzone merges onto the one child of the default slot.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}
