<script setup lang="ts">
import { computed, mergeProps, nextTick, ref, shallowRef, useAttrs, useTemplateRef, watch, type VNode } from 'vue';
import { formFieldStateAttrs } from '@cocokits/machines/form-field';
import {
  formatNumberFieldValue,
  getNumberFieldProps,
  numberFieldAnatomy,
  toNumberFieldFormValue,
  type NumberFieldRules,
  type NumberFieldSteps,
} from '@cocokits/machines/number-field';
import { Primitive, useFormParticipation, useLocale, useThemeAttrs } from '@cocokits/vue-core';
import { useFormFieldContext } from '../internal/form-field-context';
import { formHiddenEntries, formHiddenInputs } from '../internal/form-hidden-inputs';
import { Nodes } from '../internal/own-content';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { useDefaultModel } from '../internal/use-default-model';
import { useFieldControl } from '../internal/use-field-control';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { useNumberFieldConfig } from './number-field.config';
import { provideNumberFieldContext } from './number-field.context';
import type { NumberFieldRootEmits, NumberFieldRootProps } from './number-field.types';
import { useNumberFieldActions } from './use-number-field-actions';

defineOptions({ name: 'CckNumberFieldRoot', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the field's and the fieldset's facts decide.
const props = withDefaults(defineProps<NumberFieldRootProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  min: undefined,
  max: undefined,
  step: undefined,
  largeStep: undefined,
  formatOptions: undefined,
  locale: undefined,
  labels: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  invalid: undefined,
  pending: undefined,
  hidden: undefined,
  ariaDescribedby: undefined,
  touched: undefined,
  dirty: undefined,
  submitted: undefined,
  as: 'div',
  asChild: false,
});
defineEmits<NumberFieldRootEmits>();

defineSlots<{
  /**
   * The parts: `NumberFieldInput` and, optionally, `NumberFieldIncrement` and `NumberFieldDecrement`, in the order you
   * want them on the screen. With `asChild`, the one child the root merges onto; the parts go inside it. When not
   * set, the root is empty.
   *
   * @example
   * <NumberFieldRoot v-model="quantity">
   *   <NumberFieldDecrement />
   *   <NumberFieldInput aria-label="Quantity" />
   *   <NumberFieldIncrement />
   * </NumberFieldRoot>
   */
  default?(): unknown;
}>();

const model = useDefaultModel(props, 'modelValue', props.defaultValue);
const current = computed<number | null>(() => model.value ?? null);
const mountValue = current.value;

const attrs = useAttrs();
const field = useFormFieldContext();
const themeAttrs = useThemeAttrs(numberFieldAnatomy);
const root = useTemplateRef('root');
const input = shallowRef<HTMLInputElement | null>(null);
const hiddenInput = shallowRef<HTMLInputElement | null>(null);

const locale = useLocale(() => props.locale);
const config = useNumberFieldConfig(() => ({ labels: props.labels }));
const rules = computed<NumberFieldRules & NumberFieldSteps>(() => ({
  min: props.min,
  max: props.max,
  formatOptions: props.formatOptions,
  locale: locale.value,
  step: props.step,
  largeStep: props.largeStep,
}));

/** The text the user is typing; `null` while the input shows the number. */
const draft = ref<string | null>(null);
const focused = ref(false);
const touchedState = ref(false);
const dirtyState = ref(false);
// `reset()` clears the submitted fact until the form is submitted again.
const submittedCleared = ref(false);
// The hidden input's `invalid` event (a blocked submit): the field counts as invalid and submitted until the value
// changes, so the input shows `aria-invalid` and the field shows its error.
const blocked = ref(false);
// A new key makes the hidden input again, so the browser's reset (which clears it) cannot leave it empty.
const inputsKey = ref(0);

const primary = useFieldControl(
  field,
  input,
  () => parts.value.control,
  'gets no generated id and no description from the field, and its state does not reach the field',
);
const participation = useFormParticipation({
  elementRef: input,
  getValue: () => draft.value ?? formatNumberFieldValue(current.value, rules.value),
  onReset: () => {
    touchedState.value = false;
    dirtyState.value = false;
    blocked.value = false;
    draft.value = null;
    inputsKey.value += 1;
    model.value = mountValue;
    // The browser cleared the text; the next render writes the number again, and this call covers an unchanged one.
    void nextTick(() => {
      participation.syncValue();
    });
  },
});

const parts = computed(() =>
  getNumberFieldProps(
    {
      ...rules.value,
      value: current.value,
      labels: config.value.labels,
      form: props.form,
      id: props.id,
      name: props.name,
      disabled: props.disabled === true || participation.fieldsetDisabled.value,
      readOnly: props.readonly,
      required: props.required,
      invalid: props.invalid === true || blocked.value,
      pending: props.pending,
      touched: props.touched ?? touchedState.value,
      dirty: props.dirty ?? dirtyState.value,
      submitted: (props.submitted ?? (participation.submitted.value && !submittedCleared.value)) || blocked.value,
      focused: focused.value,
      hidden: props.hidden,
      ariaDescribedBy: props.ariaDescribedby,
    },
    field ? { ids: primary.value ? field.ids.value : undefined, state: field.own.value } : undefined,
  ),
);

useUnnamedWarning('Number field', input, {
  fix: 'Add a Label with text to its FormField, or an aria-label, or an aria-labelledby that points to an element with text, to the NumberFieldInput.',
});

// Every submit counts, also while `submitted` was already `true` before it.
watch(participation.submits, () => {
  submittedCleared.value = false;
});

/** Writes the hidden input at once: Enter must leave the number in it before the form reads it. */
function writeHidden(value: number | null): void {
  if (hiddenInput.value) hiddenInput.value.value = toNumberFieldFormValue(value);
}

const actions = useNumberFieldActions({
  value: () => current.value,
  rules: () => rules.value,
  stepLocked: () => parts.value.stepLocked,
  setValue: (next) => {
    blocked.value = false;
    dirtyState.value = true;
    writeHidden(next);
    model.value = next;
    // A number the parent does not take is undone: the hidden input follows the model afterwards.
    void nextTick(() => {
      writeHidden(current.value);
    });
  },
  draft,
});

function focusInput(): void {
  input.value?.focus();
}

provideNumberFieldContext({
  parts,
  input,
  text: computed(() => draft.value ?? parts.value.input.value),
  isEditAllowed: actions.isEditAllowed,
  onType: (text) => {
    dirtyState.value = true;
    draft.value = text;
  },
  onFocus: () => {
    focused.value = true;
  },
  onBlur: () => {
    actions.commit();
    focused.value = false;
    touchedState.value = true;
  },
  onKeydown: actions.onKeydown,
  step: (direction) => actions.step(direction),
  focusInput,
});

/** A blocked submit: the field shows the invalid and submitted facts and the input takes the focus back. */
function onInvalid(): void {
  blocked.value = true;
  // The browser focuses the invalid input right after the event, so the visible input takes the focus back after it.
  focusInput();
  setTimeout(focusInput, 0);
}

/** The hidden input renders for a name or for required; one empty input blocks the submit of an empty required field. */
function hiddenNodes(): VNode[] {
  return formHiddenInputs({
    entries: formHiddenEntries(parts.value.formInput, false),
    formInput: parts.value.formInput,
    form: props.form,
    autocomplete: 'off',
    generation: inputsKey.value,
    onInvalid,
    inputRef: setHiddenInput,
  });
}
function setHiddenInput(element: unknown): void {
  hiddenInput.value = element as HTMLInputElement | null;
}

/** The attrs are not reactive, so the template reads them through a function. The machine's facts win. */
const rootBound = (): Record<string, unknown> =>
  mergeProps(omit(attrs, 'class', ...formFieldStateAttrs), themeAttrs.value.root, omit(parts.value.root, 'class'), {
    class: [parts.value.root.class, attrs.class],
  });
/** With `asChild` the hidden input goes after the child's own children, which hold the parts. */
const withHidden = (host?: VNode[]): VNode[] => [...(host ?? []), ...hiddenNodes()];
const merges = computed(() => props.asChild || props.as === 'template');

defineExpose({
  /**
   * Moves the focus to the input. Does nothing before mount.
   *
   * @example
   * <NumberFieldRoot ref="field">...</NumberFieldRoot>
   * <!-- In the script: const field = useTemplateRef('field'); then field.value?.focus(). -->
   *
   * @cckSemantic number-field.focus
   */
  focus(options?: FocusOptions): void {
    input.value?.focus(options);
  },
  /**
   * Clears the touched, dirty and submitted state that the field keeps itself. The number and the text do not change,
   * and nothing is emitted.
   *
   * @example
   * <NumberFieldRoot ref="field">...</NumberFieldRoot>
   * <!-- In the script: const field = useTemplateRef('field'); then field.value?.reset(). -->
   *
   * @cckSemantic number-field.reset
   */
  reset(): void {
    touchedState.value = false;
    dirtyState.value = false;
    blocked.value = false;
    submittedCleared.value = true;
  },
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <NumberFieldRoot ref="field">...</NumberFieldRoot>
   * <!-- In the script: const field = useTemplateRef('field'); then field.value?.element is the root. -->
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
    :as-child="merges"
    :priority-attrs="Object.keys(omit(parts.root, 'class'))"
    :as-child-content="withHidden"
  >
    <slot />
    <Nodes v-if="!merges" :nodes="hiddenNodes()" />
  </Primitive>
</template>
