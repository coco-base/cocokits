<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { timePickerAnatomy } from '@cocokits/machines/time-picker';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { omit } from '../internal/record';
import { SegmentElement } from '../internal/segmented-field';
import { useTimePickerContext } from './time-picker.context';
import type { TimePickerFieldProps } from './time-picker.types';

defineOptions({ name: 'CckTimePickerField', inheritAttrs: false });

withDefaults(defineProps<TimePickerFieldProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * Replaces the segments. When not set, the field draws one segment for each unit of the time.
   *
   * @example
   * <TimePickerField>Time</TimePickerField>
   * @cckSemantic time-picker.default
   */
  default?(): unknown;
}>();

const ctx = useTimePickerContext('TimePickerField');
const themeAttrs = useThemeAttrs(timePickerAnatomy);
const attrs = useAttrs();
const bound = computed(() =>
  mergeProps(themeAttrs.value.field, omit(attrs, 'class'), { class: [ctx.parts.value.field.class, attrs.class] }),
);
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="['class']">
    <slot>
      <SegmentElement
        v-for="segment in ctx.handle.segments.value"
        :key="segment.id"
        :handle="ctx.handle"
        :segment="segment"
        :theme-attrs="themeAttrs.segment"
      />
    </slot>
  </Primitive>
</template>
