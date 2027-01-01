<script setup lang="ts">
import {
  computed,
  h,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
  type VNode,
} from 'vue';
import { scheduleFocus } from '@cocokits/cdk/focus';
import {
  FILE_UPLOAD_NAME_WARNING,
  FILE_UPLOAD_NO_TRIGGER_WARNING,
  checkFiles,
  fileUploadAnatomy,
  getFileUploadProps,
  writeInputFiles,
  type FileUploadProps,
} from '@cocokits/machines/file-upload';
import { isDevelopment, Primitive, useFormParticipation, useThemeAttrs } from '@cocokits/vue-core';
import { FORM_FIELD_KEY, nonEmpty, useFormFieldContext } from '../internal/form-field-context';
import { Nodes } from '../internal/own-content';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { useDefaultModel } from '../internal/use-default-model';
import { useFieldControl } from '../internal/use-field-control';
import { useFocusedFact } from '../internal/use-focused-fact';
import { useFileUploadConfig } from './file-upload.config';
import { FILE_UPLOAD_KEY } from './file-upload.context';
import type { FileUploadRootEmits, FileUploadRootProps } from './file-upload.types';

defineOptions({ name: 'CckFileUploadRoot', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the config, the field and the fieldset decide.
const props = withDefaults(defineProps<FileUploadRootProps>(), {
  modelValue: undefined,
  accept: undefined,
  multiple: undefined,
  maxFiles: undefined,
  maxSize: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  ariaDescribedby: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  invalid: undefined,
  pending: undefined,
  hidden: undefined,
  touched: undefined,
  dirty: undefined,
  submitted: undefined,
  as: 'div',
  asChild: false,
});
const emit = defineEmits<FileUploadRootEmits>();
defineSlots<{
  /**
   * The content: your triggers, dropzones and any other markup. The native input is added after it. When not set, the
   * root holds only the input.
   *
   * @example
   * <FileUploadRoot v-model="files" aria-label="Photos">
   *   <FileUploadDropzone>
   *     Drop photos here
   *     <FileUploadTrigger>Choose a photo</FileUploadTrigger>
   *   </FileUploadDropzone>
   * </FileUploadRoot>
   */
  default?(): unknown;
}>();

const NO_FILES: readonly File[] = [];
const model = useDefaultModel(props, 'modelValue', NO_FILES);
const value = computed<readonly File[]>(() => model.value ?? NO_FILES);

const attrs = useAttrs();
const field = useFormFieldContext();
const themeAttrs = useThemeAttrs(fileUploadAnatomy);
const root = useTemplateRef<ComponentPublicInstance>('root');
const element = computed(() => rootElementOf(root.value) as HTMLElement | null);
const input = shallowRef<HTMLInputElement | null>(null);

const focused = useFocusedFact(element, () => props.disabled === true || participation.fieldsetDisabled.value, field);
// Set when the focus leaves the root; a `touched` you pass wins. A form reset clears it.
const touchedState = ref(false);
const dirtyState = ref(false);
// A blocked submit (the input's `invalid` event) is a submit attempt that fires no `submit` event; a reset clears it.
const blocked = ref(false);

const config = useFileUploadConfig(() => ({
  accept: props.accept,
  multiple: props.multiple,
  maxFiles: props.maxFiles,
  maxSize: props.maxSize,
}));

const participation = useFormParticipation({
  elementRef: input,
  getValue: () => input.value?.value ?? '',
  onReset: () => {
    touchedState.value = false;
    dirtyState.value = false;
    blocked.value = false;
    // The browser emptied the input; the value follows it, and the input follows a value the parent writes in its handler.
    if (value.value.length > 0) model.value = [];
    void nextTick(syncInput);
  },
});

const primary = useFieldControl(
  field,
  element,
  () => parts.value.control,
  'gets no generated id and no description from the field, and its state does not reach the field',
  (container) => container.querySelector<HTMLElement>(enabledTrigger),
);

const state = computed<FileUploadProps>(() => ({
  ...config.value,
  value: value.value,
  id: nonEmpty(props.id),
  name: props.name,
  form: props.form,
  ariaLabel: props.ariaLabel,
  ariaLabelledBy: props.ariaLabelledby,
  ariaDescribedBy: props.ariaDescribedby,
  disabled: props.disabled === true || participation.fieldsetDisabled.value,
  readOnly: props.readonly,
  required: props.required,
  invalid: props.invalid,
  pending: props.pending,
  touched: props.touched ?? touchedState.value,
  dirty: props.dirty ?? dirtyState.value,
  submitted: props.submitted ?? (participation.submitted.value || blocked.value),
  focused: focused.value,
  hidden: props.hidden,
}));

const fieldContext = (): Parameters<typeof getFileUploadProps>[1] =>
  field
    ? { ids: primary.value ? field.ids.value : undefined, state: field.own.value, hasLabel: field.hasLabel.value }
    : undefined;

const parts = computed(() => getFileUploadProps(state.value, fieldContext()));

/** Writes the list into the native input when it holds something else. The write fires no event. */
function syncInput(): void {
  const native = input.value;
  if (!native) return;
  const held = native.files;
  const files = value.value;
  if (held?.length === files.length && files.every((file, index) => held[index] === file)) return;
  writeInputFiles(native, files);
}

/** Checks incoming files, adds the passing ones to the value and reports: the change first, then the refusals. */
function addFiles(files: readonly File[]): void {
  const current = value.value;
  const { value: next, rejections } = checkFiles(files, state.value);
  if (next !== current) {
    dirtyState.value = true;
    model.value = [...next]; // emits update:modelValue
  }
  void nextTick(syncInput);
  if (rejections.length > 0) emit('reject', rejections);
}

function onChange(): void {
  const files = [...(input.value?.files ?? [])];
  const { disabled, readOnly } = parts.value.control;
  // No file, or a dialog answered after the root got locked: nothing changes, the input shows the value again.
  if (files.length === 0 || disabled === true || readOnly === true) syncInput();
  else addFiles(files);
}

/** The first enabled trigger: the only focusable way into the control. A disabled one may be no native button. */
const enabledTrigger = `.${fileUploadAnatomy.classes.trigger}:not(:disabled, [data-disabled])`;
function focusTrigger(options?: FocusOptions): void {
  element.value?.querySelector<HTMLElement>(enabledTrigger)?.focus(options);
}

let cancelFocus: (() => void) | undefined;
onBeforeUnmount(() => cancelFocus?.());

/** A blocked submit: the root is submitted, and the browser's focus on the hidden input moves on. */
function onInvalid(): void {
  blocked.value = true;
  focusTrigger();
  // The browser focuses the invalid input right after the event, so the trigger takes the focus again after it.
  cancelFocus?.();
  if (element.value)
    cancelFocus = scheduleFocus(element.value.ownerDocument, () => {
      focusTrigger();
    });
}

// A value the parent sets reaches the native input; nothing is reported.
watch(value, syncInput, { flush: 'post' });
onMounted(syncInput);

provide(FORM_FIELD_KEY, undefined);
provide(FILE_UPLOAD_KEY, {
  parts,
  accept: computed(() => config.value.accept),
  locked: computed(() => parts.value.control.disabled === true || parts.value.control.readOnly === true),
  openDialog: () => {
    input.value?.click();
  },
  addFiles,
  dropzoneProps: (dragging, dragReject) =>
    getFileUploadProps({ ...state.value, dragging, dragReject }, fieldContext()).dropzone,
});

// One frame after mount, so a Label that commits late has named the group.
onMounted(() => {
  if (!isDevelopment() || typeof requestAnimationFrame !== 'function') return;
  const frame = requestAnimationFrame(() => {
    if (!parts.value.named) console.warn(FILE_UPLOAD_NAME_WARNING);
    const { classes } = fileUploadAnatomy;
    const container = element.value;
    if (container?.querySelector(`.${classes.dropzone}`) && !container.querySelector(`.${classes.trigger}`)) {
      console.warn(FILE_UPLOAD_NO_TRIGGER_WARNING);
    }
  });
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
  });
});

function onFocusin(): void {
  focused.value = true;
}
function onFocusout(event: FocusEvent): void {
  if (event.relatedTarget instanceof Node && element.value?.contains(event.relatedTarget)) return;
  focused.value = false;
  touchedState.value = true;
  emit('blur', event);
}

const merged = computed(() => props.asChild || props.as === 'template');

/** The attrs are not reactive, so the template reads them through a function. The machine's facts win. */
const rootBound = (): Record<string, unknown> =>
  mergeProps(
    omit(attrs, 'class'),
    themeAttrs.value.root,
    omit(parts.value.root, 'class'),
    { onFocusin, onFocusout },
    { class: [parts.value.root.class, attrs.class] },
  );

/** The native file input: the form value. Rendered by the root, after the content. */
function inputNode(): VNode {
  const { input: native } = parts.value;
  return h('input', {
    ...themeAttrs.value.input,
    ...omit(native, 'class'),
    class: native.class,
    ref: input,
    onChange,
    // The dialog was closed without a pick; the browser may have emptied the input.
    onCancel: syncInput,
    onInvalid,
  });
}

/** With `asChild` the child keeps its own children and the input follows them. */
const withInput = (hostChildren?: VNode[]): VNode[] => [...(hostChildren ?? []), inputNode()];

defineExpose({
  /**
   * Moves the focus to the first enabled trigger. Does nothing before mount, or while every trigger is disabled.
   *
   * @example
   * <FileUploadRoot ref="upload" v-model="files" aria-label="Photos">...</FileUploadRoot>
   * <!-- In the script: const upload = useTemplateRef('upload'); then upload.value?.focus(). -->
   *
   * @cckSemantic file-upload.focus
   */
  focus(options?: FocusOptions): void {
    focusTrigger(options);
  },
  /**
   * Clears the touched, dirty and submitted state that the root keeps itself. The files do not change, and nothing is
   * emitted.
   *
   * @example
   * <FileUploadRoot ref="upload" v-model="files" aria-label="Photos">...</FileUploadRoot>
   * <!-- In the script: const upload = useTemplateRef('upload'); then upload.value?.reset(). -->
   *
   * @cckSemantic file-upload.reset
   */
  reset(): void {
    touchedState.value = false;
    dirtyState.value = false;
    blocked.value = false;
    participation.clearSubmitted();
  },
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <FileUploadRoot ref="upload" v-model="files" aria-label="Photos">...</FileUploadRoot>
   * <!-- In the script: const upload = useTemplateRef('upload'); then upload.value?.element is the root. -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return rootElementOf(root.value);
  },
});
</script>

<template>
  <Primitive
    ref="root"
    v-bind="rootBound()"
    :as="as"
    :as-child="merged"
    :priority-attrs="Object.keys(omit(parts.root, 'class'))"
    :as-child-content="withInput"
  >
    <slot />
    <Nodes v-if="!merged" :nodes="[inputNode()]" />
  </Primitive>
</template>
