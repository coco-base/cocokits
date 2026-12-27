<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { SliderRoot as BaseSliderRoot, type SliderRootEmits } from '@cocokits/vue/slider';
import { provideThemeOptions } from '@cocokits/vue-core';
import { forwardModels } from './forward-models';
import type { SliderRootProps } from './slider.types';

defineOptions({ name: 'SliderRoot' });

// A Boolean prop that is absent would be `false`; `undefined` lets the base decide.
const props = withDefaults(defineProps<SliderRootProps>(), {
  modelValue: undefined,
  modelModifiers: undefined,
  defaultValue: undefined,
  min: undefined,
  max: undefined,
  step: undefined,
  largeStep: undefined,
  minStepsBetweenThumbs: undefined,
  orientation: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  invalid: undefined,
  pending: undefined,
  hidden: undefined,
  touched: undefined,
  dirty: undefined,
  submitted: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  ariaDescribedby: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  format: undefined,
  locale: undefined,
  labels: undefined,
  as: undefined,
  asChild: undefined,
  size: undefined,
  color: undefined,
});
const emit = defineEmits<SliderRootEmits>();

defineSlots<{
  /** The track, with its range and thumbs, and the value text. */
  default?(): unknown;
}>();

// The base decides between controlled, local state and the start value: it gets the model only as the consumer wrote it.
const models = forwardModels(props, {
  modelValue: (value: never) => {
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
   * The DOM element of the root. `null` before mount.
   *
   * @cckSemantic none
   * @remarks Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return base.value?.element ?? null;
  },
  /**
   * Moves the focus to the first thumb.
   *
   * @cckSemantic none
   * @remarks The handle of the root element.
   */
  focus(options?: FocusOptions): void {
    base.value?.focus(options);
  },
  /**
   * Clears the touched, dirty and submitted facts that the Slider tracks. The value stays, and nothing is emitted.
   *
   * @cckSemantic none
   * @remarks The handle of the root element.
   */
  reset(): void {
    base.value?.reset();
  },
});

provideThemeOptions('slider', () => ({
  size: props.size,
  color: props.color,
}));
</script>

<template>
  <BaseSliderRoot
    ref="base"
    v-bind="models()"
    :default-value="defaultValue"
    :min="min"
    :max="max"
    :step="step"
    :large-step="largeStep"
    :min-steps-between-thumbs="minStepsBetweenThumbs"
    :orientation="orientation"
    :disabled="disabled"
    :readonly="readonly"
    :required="required"
    :invalid="invalid"
    :pending="pending"
    :hidden="hidden"
    :touched="touched"
    :dirty="dirty"
    :submitted="submitted"
    :name="name"
    :form="form"
    :id="id"
    :aria-describedby="ariaDescribedby"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :format="format"
    :locale="locale"
    :labels="labels"
    :as="as"
    :as-child="asChild"
    @value-commit="(value) => emit('valueCommit', value)"
    @blur="(event: FocusEvent) => emit('blur', event)"
  >
    <slot />
  </BaseSliderRoot>
</template>
