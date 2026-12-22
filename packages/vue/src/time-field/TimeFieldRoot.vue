<script setup lang="ts">
import { TIME_FIELD_DEFAULT_LABELS, getTimeFieldUnits, timeFieldAnatomy } from '@cocokits/machines/time-field';
import { SegmentedFieldRootView, useSegmentedFieldRoot } from '../internal/segmented-field-root';
import { useTimeFieldConfig } from '../internal/time-field-config';
import TimeFieldInput from './TimeFieldInput.vue';
import type { TimeFieldRootEmits, TimeFieldRootProps, TimeFieldSegmentItem } from './time-field.types';

defineOptions({ name: 'CckTimeFieldRoot', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the field's and the fieldset's facts decide.
const props = withDefaults(defineProps<TimeFieldRootProps>(), {
  id: undefined,
  ariaDescribedby: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  modelValue: undefined,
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
  as: 'div',
});
const emit = defineEmits<TimeFieldRootEmits>();

defineSlots<{
  /**
   * The segments, laid out by you. Give each entry to a `TimeFieldInput` as its `part`. When not set, the field
   * renders one `TimeFieldInput` for each segment.
   *
   * @example
   * <TimeFieldRoot aria-label="Start" v-slot="{ segments }">
   *   <TimeFieldInput v-for="s in segments" :key="s.id" :part="s.part" :segment-id="s.id" />
   * </TimeFieldRoot>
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

const config = useTimeFieldConfig(() => ({
  ...(props.labels === undefined ? {} : { labels: props.labels }),
  ...(props.granularity === undefined ? {} : { granularity: props.granularity }),
  ...(props.hourCycle === undefined ? {} : { hourCycle: props.hourCycle }),
}));
const { handle, bound } = useSegmentedFieldRoot(props, emit, {
  componentName: 'TimeField',
  anatomy: timeFieldAnatomy,
  units: (locale) => getTimeFieldUnits(locale, config.value.granularity, config.value.hourCycle),
  hourCycle: () => config.value.hourCycle,
  labels: () => ({ ...TIME_FIELD_DEFAULT_LABELS, ...config.value.labels }),
});

defineExpose({
  /**
   * Moves the focus to the first editable segment. Does nothing before mount.
   *
   * @example
   * <TimeFieldRoot ref="field" aria-label="Start" />
   * <!-- In the script: const field = useTemplateRef('field'); then field.value?.focus(). -->
   *
   * @cckSemantic *.focus
   */
  focus(options?: FocusOptions): void {
    handle.focus(options);
  },
  /**
   * Clears the touched, dirty and submitted state that the field keeps itself and shows the value again. The value
   * does not change, and no `update:modelValue` is emitted.
   *
   * @example
   * <TimeFieldRoot ref="field" aria-label="Start" />
   * <!-- In the script: const field = useTemplateRef('field'); then field.value?.reset(). -->
   *
   * @cckSemantic *.reset
   */
  reset(): void {
    handle.reset();
  },
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component. It is `null` before mount.
   *
   * @example
   * <TimeFieldRoot ref="field" aria-label="Start" />
   * <!-- In the script: const field = useTemplateRef('field'); then field.value?.element is the root. -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return handle.element();
  },
});
</script>

<template>
  <SegmentedFieldRootView :handle="handle" :bound="bound()" :as="as" :input="TimeFieldInput">
    <template v-if="$slots.default" #default="{ segments }">
      <slot :segments="segments" />
    </template>
  </SegmentedFieldRootView>
</template>
