<script setup lang="ts">
import { inject, useTemplateRef } from 'vue';
import { DatePickerRoot as BaseDatePickerRoot, type DatePickerRootEmits } from '@cocokits/vue/date-picker';
import { provideThemeOptions } from '@cocokits/vue-core';
import { resolveInheritedValue } from '@cocokits/theme-cocokits';
import { forwardModels } from './forward-models';
import { formFieldThemeKey } from './theme-keys';
import type { DatePickerRootProps } from './date-picker.types';

defineOptions({ name: 'DatePickerRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<DatePickerRootProps>(), {
  id: undefined,
  ariaDescribedby: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  modelValue: undefined,
  modelModifiers: undefined,
  defaultValue: undefined,
  open: undefined,
  openModifiers: undefined,
  defaultOpen: undefined,
  closeOnSelect: undefined,
  min: undefined,
  max: undefined,
  isDateUnavailable: undefined,
  dayConfig: undefined,
  defaultFocusedValue: undefined,
  defaultView: undefined,
  minView: undefined,
  numberOfMonths: undefined,
  pagedNavigation: undefined,
  locale: undefined,
  labels: undefined,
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
});
const emit = defineEmits<DatePickerRootEmits>();

defineSlots<{
  /**
   * The parts of the picker, laid out by you. When not set, the root draws the default layout.
   *
   * @example
   * <DatePickerRoot v-model="birthday" aria-label="Birthday">
   *   <DatePickerField />
   *   <DatePickerTrigger />
   *   <DatePickerContent />
   * </DatePickerRoot>
   * @cckSemantic date-picker.default
   * @cckParity The children of the root.
   */
  default?(): unknown;
}>();

// The base decides between controlled, local state and the start values: it gets the models only as the consumer
// wrote them.
const models = forwardModels(props, {
  modelValue: (value: DatePickerRootEmits['update:modelValue'][0]) => {
    emit('update:modelValue', value);
  },
  open: (value: boolean) => {
    emit('update:open', value);
  },
});

const base = useTemplateRef<{
  focus(options?: FocusOptions): void;
  reset(): void;
  readonly element: HTMLElement | null;
}>('base');

defineExpose({
  /**
   * Moves the focus to the first editable segment. Does nothing before mount.
   *
   * @example
   * <DatePickerRoot ref="picker" aria-label="Birthday" />
   * <!-- In the script: const picker = useTemplateRef('picker'); then picker.value?.focus(). -->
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
   * @example
   * <DatePickerRoot ref="picker" aria-label="Birthday" />
   * <!-- In the script: const picker = useTemplateRef('picker'); then picker.value?.reset(). -->
   *
   * @cckSemantic *.reset
   */
  reset(): void {
    base.value?.reset();
  },
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component. It is `null` before mount.
   *
   * @example
   * <DatePickerRoot ref="picker" aria-label="Birthday" />
   * <!-- In the script: const picker = useTemplateRef('picker'); then picker.value?.element is the root. -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): HTMLElement | null {
    return base.value?.element ?? null;
  },
});

const field = inject(formFieldThemeKey, null);
provideThemeOptions('date-picker', () => ({ size: resolveInheritedValue(props.size, field?.().size) }));
</script>

<template>
  <BaseDatePickerRoot
    ref="base"
    v-bind="models()"
    :id="id"
    :aria-describedby="ariaDescribedby"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :default-value="defaultValue"
    :default-open="defaultOpen"
    :close-on-select="closeOnSelect"
    :min="min"
    :max="max"
    :is-date-unavailable="isDateUnavailable"
    :day-config="dayConfig"
    :default-focused-value="defaultFocusedValue"
    :default-view="defaultView"
    :min-view="minView"
    :number-of-months="numberOfMonths"
    :paged-navigation="pagedNavigation"
    :locale="locale"
    :labels="labels"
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
  >
    <template #default>
      <slot />
    </template>
  </BaseDatePickerRoot>
</template>
