<script setup lang="ts">
import { Primitive } from '@cocokits/vue-core';
import { Nodes } from '../internal/own-content';
import { PopoverRoot } from '../popover';
import { DatePickerDefaultLayout } from './default-layout';
import type { DatePickerRootEmits, DatePickerRootProps } from './date-picker-root.types';
import { useDatePickerRoot } from './use-date-picker-root';

defineOptions({ name: 'CckDatePickerRoot', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the field's and the fieldset's facts decide.
const props = withDefaults(defineProps<DatePickerRootProps>(), {
  id: undefined,
  ariaDescribedby: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  modelValue: undefined,
  defaultValue: undefined,
  open: undefined,
  defaultOpen: false,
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
  as: 'div',
});
const emit = defineEmits<DatePickerRootEmits>();
defineSlots<{
  /**
   * The parts of the picker: the field, the trigger and the content. When not set, the root draws the default layout:
   * the field, the trigger with its icon, and the popup with the calendar.
   *
   * @example
   * <DatePickerRoot v-model="day" aria-label="Birthday">
   *   <DatePickerField />
   *   <DatePickerTrigger />
   *   <DatePickerContent />
   * </DatePickerRoot>
   * @cckSemantic date-picker.default
   * @cckParity The children of the root.
   */
  default?(): unknown;
}>();

const root = useDatePickerRoot(false, props, {
  focus: (event) => {
    emit('focus', event);
  },
  blur: (event) => {
    emit('blur', event);
  },
});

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
    root.focus(options);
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
    root.reset();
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
    return root.element();
  },
});
</script>

<template>
  <Primitive :ref="root.follow" v-bind="root.bound.value" :as="as">
    <PopoverRoot :open="root.open.value" modal @update:open="root.onPopoverOpen">
      <slot><DatePickerDefaultLayout :range="false" /></slot>
      <Nodes :nodes="root.hiddenInputs()" />
    </PopoverRoot>
  </Primitive>
</template>
