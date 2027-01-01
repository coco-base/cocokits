import {
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import {
  injectComponentConfig,
  injectFormParticipation,
  themeAttrs,
  type FormParticipationBinding,
} from '@cocokits/angular-core';
import {
  CckFormControlBase,
  handleHiddenInputInvalid,
  holdsFocus,
  reportRequiredList,
} from '@cocokits/angular/form-control';
import {
  FILE_UPLOAD_CONFIG_DEFAULTS,
  FILE_UPLOAD_NAME_WARNING,
  FILE_UPLOAD_NO_TRIGGER_WARNING,
  checkFiles,
  fileUploadAnatomy,
  getFileUploadProps,
  writeInputFiles,
  type FileUploadChangeReason,
  type FileUploadParts,
  type FileUploadProps,
  type FileUploadRejection,
} from '@cocokits/machines/file-upload';
import type { ReasonValueChangeEvent } from '@cocokits/shared';
import { visuallyHiddenStyleText } from '@cocokits/utils';
import { CCK_FILE_UPLOAD_CONFIG, type CckFileUploadConfig } from './file-upload-config';

export type {
  FileUploadChangeReason,
  FileUploadRejectReason,
  FileUploadRejection,
} from '@cocokits/machines/file-upload';

/** What `valueChangeDetails` sends: the new `value`, the `reason` and the `event`. */
export type FileUploadChangeDetails = ReasonValueChangeEvent<readonly File[], FileUploadChangeReason>;

const configDefaults: CckFileUploadConfig = FILE_UPLOAD_CONFIG_DEFAULTS;

const optionalNumber = (value: unknown): number | undefined =>
  value === undefined || value === null || value === '' ? undefined : numberAttribute(value);

/**
 * A control to choose files. The value is a list of `File` objects; the app shows its own list and does the upload.
 * Write a `cckFileUploadTrigger` button inside it to open the file dialog, and a `cck-file-upload-dropzone` to take dropped files.
 *
 * @remarks The component never sends a request. It holds the native `input type="file"` (the form value) and checks every file against `accept`, `maxSize` and `maxFiles`. The root has `role="group"`.
 *
 * A pick or a drop adds the files that pass the checks. Without `multiple` the first passing file replaces the value. With it the passing files follow the current ones.
 *
 * A refused file is never in the value and never makes the control invalid. `rejected` tells the app which files were refused and why (`type`, `size`, `count`).
 *
 * Name the group. Inside a form field with a label, the label names it. Alone, write `aria-label` or `aria-labelledby`.
 * In development the group warns while nothing names it, and when it has a dropzone but no trigger.
 *
 * The value is a model: use `[(value)]` to read and change it. Changing it from code reports nothing, and the checks do not apply to it.
 *
 * The component works with Signal Forms, where `required()` alone blocks a submit while the list is empty. It also works with reactive and template-driven forms.
 * The native input makes `FormData`, `required`, `form` and a form reset work. A form reset empties the value.
 *
 * @example
 * <cck-file-upload aria-label="Attachments" [(value)]="files" (rejected)="onRejected($event)">
 *   <cck-file-upload-dropzone>
 *     Drop files here or <button type="button" cckFileUploadTrigger>browse</button>
 *   </cck-file-upload-dropzone>
 * </cck-file-upload>
 * @cckPart root
 * @cckSlot default - The triggers and dropzones. When not set, the group has only the file input.
 */
@Component({
  selector: 'cck-file-upload',
  exportAs: 'cckFileUpload',
  encapsulation: ViewEncapsulation.None,
  host: {
    '[attr.role]': 'parts().root.role',
    '[attr.id]': 'parts().root.id ?? null',
    '[attr.aria-label]': 'parts().root["aria-label"] ?? null',
    '[attr.aria-labelledby]': 'parts().root["aria-labelledby"] ?? null',
    '[attr.aria-describedby]': 'parts().root["aria-describedby"] ?? null',
    '[attr.data-filled]': 'parts().root["data-filled"]',
    '[attr.name]': 'null',
    '[attr.form]': 'null',
    '[attr.disabled]': 'null',
    '[attr.readonly]': 'null',
    '[attr.required]': 'null',
    '[attr.accept]': 'null',
    '[attr.multiple]': 'null',
    '[attr.maxfiles]': 'null',
    '[attr.maxsize]': 'null',
    '[attr.value]': 'null',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <ng-content />
    <input
      #input
      type="file"
      tabindex="-1"
      aria-hidden="true"
      [class]="parts().input.class"
      [attr.style]="hiddenStyle"
      [attr.name]="parts().input.name ?? null"
      [attr.form]="parts().input.form ?? null"
      [attr.required]="parts().input.required ? '' : null"
      [attr.disabled]="parts().input.disabled ? '' : null"
      [attr.multiple]="parts().input.multiple ? '' : null"
      [attr.accept]="parts().input.accept ?? null"
      (change)="onChange($event)"
      (cancel)="onCancel()"
      (invalid)="onInvalid($event)"
    />
  `,
})
export class CckFileUpload extends CckFormControlBase implements FormValueControl<readonly File[]> {
  /**
   * The chosen files, in the order they were added. A form reset sets it to an empty list.
   *
   * When not set, the list is empty.
   *
   * @remarks Changing the value from code never emits `valueChangeDetails`, and `accept`, `maxSize` and `maxFiles` do not check it. There is no initial value: a file cannot exist before the user chooses it.
   * @example
   * <cck-file-upload aria-label="Attachments" [(value)]="files" />
   * <!-- In the class: readonly files = signal<readonly File[]>([]); -->
   * @cckSemantic file-upload.value
   * @defaultValue []
   */
  readonly value = model<readonly File[]>([]);

  /**
   * Emits after the user picks or drops files and changes the value, and after a form reset that changes it. It sends the new `value`, the `reason` (`'pick'`, `'drop'` or `'form-reset'`) and the `event`.
   * @remarks It never emits when the parent or a forms library changes the value. When files were also refused, `rejected` emits right after it.
   * @example
   * <cck-file-upload aria-label="Attachments" (valueChangeDetails)="onChange($event.value, $event.reason)" />
   * <!-- In the class: onChange(files: readonly File[], reason: FileUploadChangeReason) { console.log(files.length, reason); } -->
   * @cckSemantic file-upload.valueChange
   */
  readonly valueChangeDetails = output<FileUploadChangeDetails>();

  /**
   * Emits after a pick or a drop in which at least one file was refused. It sends each refused file with its reasons: `'type'`, `'size'` or `'count'`.
   * @remarks A refused file is never in the value and never makes the control invalid. Show the message in your own markup.
   * @example
   * <cck-file-upload aria-label="Photos" accept="image/*" (rejected)="onRejected($event)" />
   * <!-- In the class: onRejected(rejections: readonly FileUploadRejection[]) { console.log(rejections[0].reasons); } -->
   * @cckSemantic file-upload.reject
   */
  readonly rejected = output<readonly FileUploadRejection[]>();

  /**
   * The file types that a pick or a drop accepts, in the native `accept` format, for example `"image/*,.pdf"`. The browser's dialog only uses it as a hint, so the component checks every file itself. When not set, the File upload config gives the value, else every type passes.
   * @example
   * <cck-file-upload aria-label="Photos" accept="image/*,.pdf" />
   * @cckSemantic file-upload.accept
   */
  readonly accept = input<string | undefined>(undefined);

  /**
   * Whether the user can choose more than one file. With it, a pick or a drop adds files to the value. When not set, the File upload config gives the value, else `false`.
   * @remarks Without `multiple`, a pick replaces the value.
   * @example
   * <cck-file-upload aria-label="Attachments" multiple />
   * @cckSemantic file-upload.multiple
   * @defaultValue false
   */
  readonly multiple = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value === undefined ? undefined : booleanAttribute(value)),
  });

  /**
   * The most files the value may hold. It works with `multiple`; a file that finds no place is refused with the reason `'count'`. When not set, the File upload config gives the value, else there is no limit.
   * @example
   * <cck-file-upload aria-label="Attachments" multiple [maxFiles]="5" />
   * @cckSemantic file-upload.maxFiles
   */
  readonly maxFiles = input<number | undefined, unknown>(undefined, { transform: optionalNumber });

  /**
   * The largest file, in bytes. A larger file is refused with the reason `'size'`. When not set, the File upload config gives the value, else there is no limit.
   * @example
   * <cck-file-upload aria-label="Receipt" [maxSize]="1_000_000" />
   * @cckSemantic file-upload.maxSize
   */
  readonly maxSize = input<number | undefined, unknown>(undefined, { transform: optionalNumber });

  /**
   * The `name` that `FormData` sends with the files. When not set, the name is the path of the bound forms control, or empty without a forms library. Without a name, the form sends no file.
   * @example
   * <form>
   *   <cck-file-upload name="files" required aria-label="Attachments" />
   * </form>
   * @cckSemantic file-upload.name
   * @defaultValue ''
   */
  override readonly name = input('');

  /**
   * The `id` of the form that the native file input belongs to. Use it when the control is outside its form. When not set, the form around the control owns the input.
   * @cckSemantic file-upload.form
   */
  readonly form = input<string | undefined>(undefined);

  /**
   * The `id` of the root. When not set, the root gets `<fieldId>-control` inside a form field, or no id outside one.
   * @cckSemantic file-upload.id
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * The accessible name of the group, as `aria-label`. When not set, name the group with the label of a form field or with `aria-labelledby`.
   * @cckSemantic file-upload.ariaLabel
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the group, as `aria-labelledby`. When not set, no element names the group through this input.
   * @cckSemantic file-upload.ariaLabelledBy
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * The ids of the elements that describe the group, as `aria-describedby`. When not set, the group has no description of its own.
   * @remarks Inside a form field, the field adds the ids of its hints and errors after yours.
   * @cckSemantic file-upload.ariaDescribedBy
   */
  override readonly ariaDescribedBy = input<string | undefined>(undefined, { alias: 'aria-describedby' });

  /** The theme attributes of every part; the root's are applied to the host, the others by the parts. @internal */
  readonly _theme = themeAttrs(fileUploadAnatomy);

  protected readonly hiddenStyle = visuallyHiddenStyleText;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');
  /** The limits: instance inputs, the nearest provider, the app-wide key, then the built-in defaults. */
  private readonly config = injectComponentConfig('fileUpload', CCK_FILE_UPLOAD_CONFIG, configDefaults, () => ({
    accept: this.accept(),
    multiple: this.multiple(),
    maxFiles: this.maxFiles(),
    maxSize: this.maxSize(),
  }));
  /** The value as a list: `ngModel` first writes `null` and `undefined` into the model. */
  private readonly items = computed((): readonly File[] => (this.value() as readonly File[] | null | undefined) ?? []);

  /** Whether a submit was blocked, a submit attempt that fires no `submit` event. A reset clears it. */
  private readonly blockedSubmit = signal(false);

  private readonly formBinding = injectFormParticipation({
    element: () => this.inputRef().nativeElement,
    getValue: () => this.inputRef().nativeElement.value,
    onReset: (event) => {
      this.blockedSubmit.set(false);
      this.onNativeReset(event);
    },
  });

  /** The base clears the submitted fact through this on `reset()` and on a reset of a bound forms control. */
  protected readonly participation: FormParticipationBinding = {
    ...this.formBinding,
    clearSubmitted: () => {
      this.blockedSubmit.set(false);
      this.formBinding.clearSubmitted();
    },
  };

  private readonly state = computed<FileUploadProps>(() => {
    const { accept, multiple, maxFiles, maxSize } = this.config();
    return {
      ...this.facts(),
      id: this.id(),
      form: this.form(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledBy: this.ariaLabelledBy(),
      value: this.items(),
      accept,
      multiple,
      maxFiles,
      maxSize,
    };
  });

  protected readonly parts = computed(() => {
    const state = this.state();
    const submitted = this.submitted() ?? (state.submitted === true || this.blockedSubmit());
    return getFileUploadProps({ ...state, submitted }, this.fieldContext());
  });

  constructor() {
    super();
    reportRequiredList(this.value, this.required);
    // A value the parent or a forms library sets reaches the native input; nothing is reported.
    afterRenderEffect(() => {
      const files = this.items();
      untracked(() => {
        this.syncInput(files);
      });
    });
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
      if (!untracked(this.parts).named) console.warn(FILE_UPLOAD_NAME_WARNING);
      const { classes } = fileUploadAnatomy;
      if (this.element.querySelector('.' + classes.dropzone) && !this.element.querySelector('.' + classes.trigger)) {
        console.warn(FILE_UPLOAD_NO_TRIGGER_WARNING);
      }
    });
  }

  /**
   * Moves the focus to the first enabled trigger. Signal Forms calls it to focus the first invalid field.
   * @example
   * // control = viewChild.required(<your form control class>)
   * this.control().focus();
   * @cckSemantic file-upload.focus
   */
  override focus(options?: FocusOptions): void {
    super.focus(options);
  }

  /**
   * Clears the touched, dirty and submitted state that the control keeps itself. It does not change the value. Signal Forms calls it when the field resets.
   * @example
   * // control = viewChild.required(<your form control class>)
   * this.control().reset();
   * @cckSemantic file-upload.reset
   */
  override reset(): void {
    super.reset();
  }

  /** The first enabled trigger, the only focusable way into the control. */
  protected controlElement(): HTMLElement | null {
    return this.element.querySelector<HTMLElement>(`.${fileUploadAnatomy.classes.trigger}:not(:disabled)`);
  }

  protected restoreMount(event: Event): void {
    if (this.items().length === 0) return;
    this.value.set([]);
    this.valueChangeDetails.emit({ value: [], reason: 'form-reset', event });
  }

  /** A trigger opens the file dialog of the native input. @internal */
  _openDialog(): void {
    this.inputRef().nativeElement.click();
  }

  /** Whether the user cannot change the value: the trigger opens nothing and the dropzone takes nothing. @internal */
  _locked(): boolean {
    const { disabled, readOnly } = this.parts().control;
    return disabled === true || readOnly === true;
  }

  /** The props of every part. @internal */
  _parts(): FileUploadParts {
    return this.parts();
  }

  /** The props of a dropzone that follows a drag of its own. @internal */
  _dropzoneProps(dragging: boolean, dragReject: boolean): FileUploadParts['dropzone'] {
    return getFileUploadProps({ ...this.state(), dragging, dragReject }, this.fieldContext()).dropzone;
  }

  /** The `accept` now in force, for a dropzone to judge a drag. @internal */
  _accept(): string | undefined {
    return this.config().accept;
  }

  /**
   * Checks incoming files, adds the passing ones to the value and reports. A pick and a drop use it.
   *
   * @param files - The incoming files.
   * @param reason - `'pick'` or `'drop'`.
   * @param event - The event that brought the files.
   * @internal
   */
  _addFiles(files: readonly File[], reason: 'pick' | 'drop', event: Event): void {
    const current = this.items();
    const { value, rejections } = checkFiles(files, this.state());
    if (value !== current) {
      this.value.set(value);
      this.dirtyState.set(true);
      this.valueChangeDetails.emit({ value, reason, event });
    }
    this.syncInput(this.items());
    if (rejections.length > 0) this.rejected.emit(rejections);
  }

  protected onChange(event: Event): void {
    const files = [...(this.inputRef().nativeElement.files ?? [])];
    // No file, or a dialog answered after the root got locked: nothing changes, the input shows the value again.
    if (files.length === 0 || this._locked()) this.syncInput(this.items());
    else this._addFiles(files, 'pick', event);
  }

  /** The dialog was closed without a pick; the browser may have emptied the input. */
  protected onCancel(): void {
    this.syncInput(this.items());
  }

  protected onInvalid(event: Event): void {
    handleHiddenInputInvalid(event, () => {
      this.controlElement()?.focus();
    });
    this.blockedSubmit.set(true);
  }

  /** Focus left the control when it goes to nothing or to an element outside it; it stays while it moves inside. */
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.element.contains(next)) return;
    this.onBlur();
    this.focused.set(holdsFocus(this.element));
  }

  /** Writes the list into the native input when it holds something else. Browser only. */
  private syncInput(files: readonly File[]): void {
    const input = this.inputRef().nativeElement;
    const held = input.files;
    if (held?.length === files.length && files.every((file, index) => held[index] === file)) return;
    writeInputFiles(input, files);
  }
}
