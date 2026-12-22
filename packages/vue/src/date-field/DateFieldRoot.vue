<script setup lang="ts">
import { DATE_FIELD_DEFAULT_LABELS, DATE_FIELD_UNITS, dateFieldAnatomy } from '@cocokits/machines/date-field';
import { useDateFieldConfig } from '../internal/date-field-config';
import { SegmentedFieldRootView, useSegmentedFieldRoot } from '../internal/segmented-field-root';
import DateFieldInput from './DateFieldInput.vue';
import type { DateFieldRootEmits, DateFieldRootProps, DateFieldSegmentItem } from './date-field.types';

defineOptions({ name: 'CckDateFieldRoot', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the field's and the fieldset's facts decide.
const props = withDefaults(defineProps<DateFieldRootProps>(), {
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
const emit = defineEmits<DateFieldRootEmits>();

defineSlots<{
  /**
   * The segments, laid out by you. Give each entry to a `DateFieldInput` as its `part`. When not set, the field
   * renders one `DateFieldInput` for each segment.
   *
   * @example
   * <DateFieldRoot aria-label="Birthday" v-slot="{ segments }">
   *   <DateFieldInput v-for="s in segments" :key="s.id" :part="s.part" :segment-id="s.id" />
   * </DateFieldRoot>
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
    segments: readonly DateFieldSegmentItem[];
  }): unknown;
}>();

const config = useDateFieldConfig(() => (props.labels === undefined ? undefined : { labels: props.labels }));
const { handle, bound } = useSegmentedFieldRoot(props, emit, {
  componentName: 'DateField',
  anatomy: dateFieldAnatomy,
  units: () => DATE_FIELD_UNITS,
  labels: () => ({ ...DATE_FIELD_DEFAULT_LABELS, ...config.value.labels }),
});

defineExpose({
  /**
   * Moves the focus to the first editable segment. Does nothing before mount.
   *
   * @example
   * <DateFieldRoot ref="field" aria-label="Birthday" />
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
   * <DateFieldRoot ref="field" aria-label="Birthday" />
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
   * <DateFieldRoot ref="field" aria-label="Birthday" />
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
  <SegmentedFieldRootView :handle="handle" :bound="bound()" :as="as" :input="DateFieldInput">
    <template v-if="$slots.default" #default="{ segments }">
      <slot :segments="segments" />
    </template>
  </SegmentedFieldRootView>
</template>
