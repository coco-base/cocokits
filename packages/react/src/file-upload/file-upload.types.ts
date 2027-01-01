import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, Ref, RefCallback } from 'react';
import type {
  FileUploadChangeReason,
  FileUploadRejectReason,
  FileUploadRejection,
} from '@cocokits/machines/file-upload';
import type { ReasonChangeEvent } from '@cocokits/shared';
import type { RenderProp } from '../internal/render-element';

export type { FileUploadChangeReason, FileUploadRejectReason, FileUploadRejection };

/** What `onValueChange` receives besides the list of files: the `reason` and the `event` behind the change. */
export type FileUploadChangeDetails = ReasonChangeEvent<FileUploadChangeReason>;

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass
 * all of them, `children` and `ref` included, to one element.
 */
export interface FileUploadRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute: the facts of the part and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part, the `ref` of the rendered element and the `ref` of the part itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/** The element that `ref` reaches, with the two methods of the File upload: `focus()` and `reset()`. */
export interface FileUploadElement extends HTMLElement {
  /**
   * Moves the focus to the first enabled trigger. Does nothing while every trigger is disabled.
   *
   * @example
   * ref.current?.focus();
   * @cckSemantic file-upload.focus
   */
  focus(options?: FocusOptions): void;
  /**
   * Clears the touched, dirty and submitted facts of the root. The files do not change, and `onValueChange` is not
   * called.
   *
   * @example
   * ref.current?.reset();
   * @cckSemantic file-upload.reset
   */
  reset(): void;
}

/**
 * Props of the {@link FileUploadRoot}. Native `div` props pass through to the root, and `ref` reaches it. Name the
 * group with a `Label` inside a `FormField`, or with `aria-label` or `aria-labelledby`.
 */
export interface FileUploadRootProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'ref' | 'color' | 'defaultValue' | 'hidden' | 'onChange'
> {
  /**
   * The ref of the File upload. It reaches the root element, with the methods `focus()` and `reset()` added. When not
   * set, the root gives its element to nobody.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly ref?: Ref<FileUploadElement> | Ref<HTMLDivElement> | undefined;
  /**
   * The parts of the group: your `FileUpload.Trigger` and `FileUpload.Dropzone`, and any text. The native input
   * follows them. When not set, the group holds only the file input.
   *
   * @example
   * <FileUpload.Root aria-label="Attachments">
   *   <FileUpload.Trigger render={<Button>Choose a file</Button>} />
   * </FileUpload.Root>
   * @cckSemantic file-upload.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The files the user chose, in the order they came; `[]` when there are none. Setting it makes the root
   * controlled.
   *
   * When not set, the root keeps its own files and starts empty. A file cannot exist before the user picks it, so
   * there is no `defaultValue`.
   *
   * @remarks
   * If you do not update it after `onValueChange`, the change still shows. A value you set is not checked against
   * `accept`, `maxSize` or `maxFiles`.
   *
   * @cckSemantic file-upload.value
   * @defaultValue []
   */
  readonly value?: readonly File[] | undefined;
  /**
   * Called after the user picks or drops files that change the list, and after a form reset that changes it. It
   * receives the new list and a details object with the `reason` (`'pick'`, `'drop'` or `'form-reset'`) and the
   * `event`. It is never called when you change `value` yourself, and not when every file was refused.
   *
   * @example
   * const [files, setFiles] = useState<readonly File[]>([]);
   * <FileUpload.Root aria-label="Attachments" value={files} onValueChange={(next) => setFiles(next)} />
   *
   * @cckSemantic file-upload.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?: ((value: readonly File[], details: FileUploadChangeDetails) => void) | undefined;
  /**
   * Called after a pick or a drop in which a file was refused, once per pick or drop, after `onValueChange`. It
   * receives each refused file with every reason it got. A refused file never enters the list and never makes the
   * control invalid.
   *
   * @example
   * <FileUpload.Root aria-label="Receipt" maxSize={1_000_000} onReject={(items) => setRefused(items.length > 0)} />
   *
   * @cckSemantic file-upload.reject
   * @cckParity The rejection callback of this component.
   */
  readonly onReject?: ((rejections: readonly FileUploadRejection[]) => void) | undefined;
  /**
   * The kinds of file the root takes, in the native `accept` format, such as `"image/*,.pdf"`. Every pick and drop
   * is checked against it, and a file that fits no token is refused with the reason `type`. It also filters the
   * file dialog.
   *
   * When not set, the value of the nearest `FileUploadConfigProvider`, then the app-wide `fileUpload` config
   * applies. Without any, every type passes.
   *
   * @cckSemantic file-upload.accept
   */
  readonly accept?: string | undefined;
  /**
   * Whether the list may hold more than one file. Off: a pick replaces the file. On: new files are added after the
   * current ones.
   *
   * When not set, the value of the nearest `FileUploadConfigProvider`, then the app-wide `fileUpload` config
   * applies, then `false`.
   *
   * @cckSemantic file-upload.multiple
   * @defaultValue false
   */
  readonly multiple?: boolean | undefined;
  /**
   * The most files the list may hold; used with `multiple`. A file that finds no place is refused with the reason
   * `count`.
   *
   * When not set, the value of the nearest `FileUploadConfigProvider`, then the app-wide `fileUpload` config
   * applies. Without any, there is no limit.
   *
   * @cckSemantic file-upload.maxFiles
   */
  readonly maxFiles?: number | undefined;
  /**
   * The largest file in bytes. A bigger file is refused with the reason `size`.
   *
   * When not set, the value of the nearest `FileUploadConfigProvider`, then the app-wide `fileUpload` config
   * applies. Without any, there is no limit.
   *
   * @cckSemantic file-upload.maxSize
   */
  readonly maxSize?: number | undefined;
  /**
   * The name of the form entry. The native file input carries it, so `FormData` has one entry per file. When not
   * set, the form does not send the files.
   *
   * @defaultValue ''
   */
  readonly name?: string | undefined;
  /**
   * The id of the form that owns the input. When not set, the nearest form around the root owns it.
   */
  readonly form?: string | undefined;
  /**
   * The `id` of the root. Inside a `FormField`, an `id` you write wins, and the `Label` follows it.
   *
   * When not set, the root takes the id of its `FormField`, and has none outside a field.
   *
   * @cckSemantic file-upload.id
   */
  readonly id?: string | undefined;
  /**
   * Names the group when no `Label` does. When not set, only `aria-labelledby` or the `Label` of the field names it.
   *
   * @cckSemantic file-upload.ariaLabel
   */
  readonly 'aria-label'?: string | undefined;
  /**
   * The id of the element that names the group. It wins over the `Label` of the field. When not set, only
   * `aria-label` or the `Label` names it.
   *
   * @cckSemantic file-upload.ariaLabelledBy
   */
  readonly 'aria-labelledby'?: string | undefined;
  /**
   * The ids of the elements that describe the group. Inside a `FormField`, the ids of its hints and then of its
   * errors follow them. When not set, only the field describes it.
   *
   * @cckSemantic file-upload.ariaDescribedBy
   */
  readonly 'aria-describedby'?: string | undefined;
  /**
   * Whether the root is disabled. The input and every trigger are natively disabled, and drops are refused. A
   * disabled `fieldset` around it, or a disabled `FormField`, also disables it.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the root is read-only. A trigger keeps the focus but has `aria-disabled="true"` and opens nothing, and
   * drops are refused.
   *
   * @defaultValue false
   */
  readonly readOnly?: boolean | undefined;
  /**
   * Whether the form needs a file before it can submit. The native input gets `required`, so the browser blocks the
   * submit while the list is empty.
   *
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid. The root shows the invalid state. A refused file does not make it invalid.
   *
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an async check of the value is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the root is hidden. It sets the native `hidden`. When not set, the root shows.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly hidden?: boolean | undefined;
  /**
   * Whether the user has left the root. A value you pass wins. When not set, the root sets it after focus first
   * leaves it.
   */
  readonly touched?: boolean | undefined;
  /**
   * Whether the user has picked or dropped files that changed the list. A value you pass wins. When not set, the
   * root sets it after the first such change.
   */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user has tried to submit the form. A value you pass wins, so you can bind the submit state of a
   * form library. When not set, a `submit` event of the form sets it, also a canceled one, and a form reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * Replaces the root element. Pass an element, or a function of the root props that returns an element. When not
   * set, the root is a `<div>`.
   *
   * @remarks
   * The parts and the native input stay. The element form keeps the `ref` of the element. The function form does
   * not work from a Server Component.
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<FileUploadRenderProps, undefined> | undefined;
}

/** Props of the {@link FileUploadTrigger}. Native `button` props pass through, and `ref` reaches the element. */
export interface FileUploadTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'color'> {
  /**
   * The label of the trigger, which is also its accessible name. When not set, the trigger has no name, so give it
   * an `aria-label` or render a Button that has one.
   *
   * @example
   * <FileUpload.Trigger>Choose a file</FileUpload.Trigger>
   * @cckSemantic file-upload.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Whether the rendered element is a native `<button>`. Set it to `false` when `render` gives another element.
   *
   * That element then gets `role="button"`, `tabindex="0"` and activation by Enter and Space, and no `type`. While the
   * root is disabled, it has `aria-disabled="true"` and is no tab stop. In development, a tag that does not match logs
   * an error.
   *
   * @defaultValue true
   * @cckSemantic none
   * @cckParity Tells the part what element `render` produces.
   */
  readonly nativeButton?: boolean | undefined;
  /**
   * Replaces the button, usually with the author's `Button`. Pass an element, or a function of the trigger props
   * that returns an element. When not set, the trigger is a `<button type="button">`.
   *
   * @remarks
   * An element that is not a `<button>` also needs `nativeButton={false}`. The function form does not work from a
   * Server Component.
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<FileUploadRenderProps, undefined> | undefined;
}

/** Props of the {@link FileUploadDropzone}. Native `div` props pass through, and `ref` reaches the element. */
export interface FileUploadDropzoneProps extends Omit<ComponentPropsWithRef<'div'>, 'color'> {
  /**
   * What the dropzone shows: text, an icon and a `FileUpload.Trigger`. When not set, the dropzone is empty.
   *
   * @example
   * <FileUpload.Dropzone>Drop files here</FileUpload.Dropzone>
   * @cckSemantic file-upload.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the `<div>`. Pass an element, or a function of the dropzone props that returns an element. When not
   * set, the dropzone is a `<div>`.
   *
   * @remarks
   * The function form does not work from a Server Component.
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<FileUploadRenderProps, undefined> | undefined;
}

/** A File upload part: a function component with its `displayName`. */
export interface FileUploadPart<P> {
  (props: P): ReactElement;
  displayName: string;
}
