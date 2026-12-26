<script setup lang="ts">
import { inject, useTemplateRef } from 'vue';
import { NumberFieldRoot as BaseNumberFieldRoot, type NumberFieldRootEmits } from '@cocokits/vue/number-field';
import { provideThemeOptions } from '@cocokits/vue-core';
import { resolveInheritedValue } from '@cocokits/theme-cocokits';
import { forwardModels } from './forward-models';
import { formFieldThemeKey } from './theme-keys';
import type { NumberFieldRootProps } from './number-field.types';

defineOptions({ name: 'NumberFieldRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<NumberFieldRootProps>(), {
  modelValue: undefined,
  modelModifiers: undefined,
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
  as: undefined,
  asChild: undefined,
  size: undefined,
  stepperLayout: undefined,
});
const emit = defineEmits<NumberFieldRootEmits>();

defineSlots<{
  /** The parts: `NumberFieldInput` and, optionally, `NumberFieldIncrement` and `NumberFieldDecrement`. */
  default?(): unknown;
}>();

// The base decides between controlled, local state and the start value: it gets the model only as the consumer wrote it.
const models = forwardModels(props, {
  modelValue: (value: number | null) => {
    emit('update:modelValue', value);
  },
});

const base = useTemplateRef<{
  readonly element: Element | null;
  focus(options?: FocusOptions): void;
  reset(): void;
}>('base');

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
    base.value?.focus(options);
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
    base.value?.reset();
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
    return base.value?.element ?? null;
  },
});

const field = inject(formFieldThemeKey, null);
const size = () => resolveInheritedValue(props.size, field?.().size);
provideThemeOptions('number-field', () => ({ size: size(), stepperLayout: props.stepperLayout }));
</script>

<template>
  <BaseNumberFieldRoot
    ref="base"
    v-bind="models()"
    :default-value="defaultValue"
    :min="min"
    :max="max"
    :step="step"
    :large-step="largeStep"
    :format-options="formatOptions"
    :locale="locale"
    :labels="labels"
    :name="name"
    :form="form"
    :id="id"
    :disabled="disabled"
    :readonly="readonly"
    :required="required"
    :invalid="invalid"
    :pending="pending"
    :hidden="hidden"
    :aria-describedby="ariaDescribedby"
    :touched="touched"
    :dirty="dirty"
    :submitted="submitted"
    :as="as"
    :as-child="asChild"
    @blur="(event: FocusEvent) => emit('blur', event)"
  >
    <slot />
  </BaseNumberFieldRoot>
</template>
