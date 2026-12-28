<script setup lang="ts">
import { inject, useTemplateRef } from 'vue';
import {
  TimePickerRoot as BaseTimePickerRoot,
  type TimePickerOptionSelectedDetails,
  type TimePickerRootEmits,
} from '@cocokits/vue/time-picker';
import { provideThemeOptions } from '@cocokits/vue-core';
import { resolveInheritedValue } from '@cocokits/theme-cocokits';
import { forwardModels } from './forward-models';
import { formFieldThemeKey } from './theme-keys';
import type { TimePickerRootProps } from './time-picker.types';

defineOptions({ name: 'TimePickerRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<TimePickerRootProps>(), {
  id: undefined,
  ariaDescribedby: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  modelValue: undefined,
  modelModifiers: undefined,
  defaultValue: undefined,
  open: undefined,
  defaultOpen: undefined,
  min: undefined,
  max: undefined,
  interval: undefined,
  options: undefined,
  optionConfig: undefined,
  locale: undefined,
  labels: undefined,
  granularity: undefined,
  hourCycle: undefined,
  name: undefined,
  form: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  invalid: undefined,
  pending: undefined,
  hidden: undefined,
  touched: undefined,
  dirty: undefined,
  submitted: undefined,
  as: undefined,
  size: undefined,
  indicator: undefined,
});
const emit = defineEmits<TimePickerRootEmits>();

defineSlots<{
  /**
   * The parts of the picker. When not set, the root draws the field, the trigger and the list.
   *
   * @cckSemantic time-picker.default
   */
  default?(): unknown;
}>();

// The base decides between controlled, local state and the start value: it gets the models only as the consumer wrote them.
const models = forwardModels(props, {
  modelValue: (value: Date | null) => {
    emit('update:modelValue', value);
  },
  open: (value: boolean) => {
    emit('update:open', value);
  },
});

const base = useTemplateRef<{
  focus(options?: FocusOptions): void;
  reset(): void;
  readonly element: Element | null;
}>('base');

defineExpose({
  /**
   * Moves the focus to the first editable segment. Does nothing before mount.
   *
   * @cckSemantic *.focus
   */
  focus(options?: FocusOptions): void {
    base.value?.focus(options);
  },
  /**
   * Clears the touched, dirty and submitted state that the picker keeps itself and shows the value again. The value
   * does not change, and no `update:modelValue` is emitted.
   *
   * @cckSemantic *.reset
   */
  reset(): void {
    base.value?.reset();
  },
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component. It is `null` before mount.
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return base.value?.element ?? null;
  },
});

const field = inject(formFieldThemeKey, null);
provideThemeOptions('time-picker', () => ({
  size: resolveInheritedValue(props.size, field?.().size),
  indicator: props.indicator,
}));
</script>

<template>
  <BaseTimePickerRoot
    ref="base"
    v-bind="models()"
    :id="id"
    :aria-describedby="ariaDescribedby"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :default-value="defaultValue"
    :default-open="defaultOpen"
    :min="min"
    :max="max"
    :interval="interval"
    :options="options"
    :option-config="optionConfig"
    :locale="locale"
    :labels="labels"
    :granularity="granularity"
    :hour-cycle="hourCycle"
    :name="name"
    :form="form"
    :disabled="disabled"
    :readonly="readonly"
    :required="required"
    :invalid="invalid"
    :pending="pending"
    :hidden="hidden"
    :touched="touched"
    :dirty="dirty"
    :submitted="submitted"
    :as="as"
    @focus="(event: FocusEvent) => emit('focus', event)"
    @blur="(event: FocusEvent) => emit('blur', event)"
    @option-selected="(details: TimePickerOptionSelectedDetails) => emit('optionSelected', details)"
  >
    <template v-if="$slots.default" #default>
      <slot />
    </template>
  </BaseTimePickerRoot>
</template>
