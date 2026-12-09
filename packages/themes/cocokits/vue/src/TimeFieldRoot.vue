<script setup lang="ts">
import { inject, useTemplateRef } from 'vue';
import {
  TimeFieldRoot as BaseTimeFieldRoot,
  type TimeFieldRootEmits,
  type TimeFieldSegmentItem,
} from '@cocokits/vue/time-field';
import { provideThemeOptions } from '@cocokits/vue-core';
import { resolveInheritedValue } from '@cocokits/theme-cocokits';
import { forwardModels } from './forward-models';
import { formFieldThemeKey } from './theme-keys';
import type { TimeFieldRootProps } from './time-field.types';

defineOptions({ name: 'TimeFieldRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<TimeFieldRootProps>(), {
  id: undefined,
  ariaDescribedby: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  modelValue: undefined,
  modelModifiers: undefined,
  defaultValue: undefined,
  min: undefined,
  max: undefined,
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
});
const emit = defineEmits<TimeFieldRootEmits>();

defineSlots<{
  /**
   * The segments, laid out by you. Give each entry to a `TimeFieldInput` as its `part`. When not set, the field renders
   * one `TimeFieldInput` for each segment.
   *
   * @cckSemantic none
   * @cckParity Only this framework lays out the segments in a slot.
   */
  default?(props: {
    /**
     * The segments in reading order: the unit (`part`), the text to show (`value`) and the `id`.
     *
     * @cckSemantic none
     * @cckParity The `segments` of the slot of the reference.
     */
    segments: readonly TimeFieldSegmentItem[];
  }): unknown;
}>();

// The base decides between controlled, local state and the start value: it gets the model only as the consumer wrote it.
const models = forwardModels(props, {
  modelValue: (value: Date | null) => {
    emit('update:modelValue', value);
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
   * Clears the touched, dirty and submitted state that the field keeps itself and shows the value again. The value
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
provideThemeOptions('time-field', () => ({ size: resolveInheritedValue(props.size, field?.().size) }));
</script>

<template>
  <BaseTimeFieldRoot
    ref="base"
    v-bind="models()"
    :id="id"
    :aria-describedby="ariaDescribedby"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :default-value="defaultValue"
    :min="min"
    :max="max"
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
  >
    <template #default="slotProps">
      <slot v-bind="slotProps" />
    </template>
  </BaseTimeFieldRoot>
</template>
