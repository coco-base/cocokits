<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { timePickerAnatomy } from '@cocokits/machines/time-picker';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { buttonPartKind, typedForKind } from '../internal/button-part';
import { toVueListeners } from '../internal/listeners';
import { omit } from '../internal/record';
import { useTimePickerContext } from './time-picker.context';
import TimePickerTriggerIcon from './TimePickerTriggerIcon.vue';
import type { TimePickerTriggerProps } from './time-picker.types';

defineOptions({ name: 'CckTimePickerTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<TimePickerTriggerProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The content of the trigger. When not set, it holds a `TimePickerTriggerIcon`.
   *
   * @example
   * <TimePickerTrigger>Choose</TimePickerTrigger>
   * @cckSemantic time-picker.default
   */
  default?(): unknown;
}>();

const ctx = useTimePickerContext('TimePickerTrigger');
const themeAttrs = useThemeAttrs(timePickerAnatomy);
const attrs = useAttrs();
const kind = computed(() => buttonPartKind(props.as, props.asChild));

/** The names the machine owns on the trigger; an author's value can never replace them. */
const RESERVED = [
  'id',
  'type',
  'role',
  'disabled',
  'aria-haspopup',
  'aria-expanded',
  'aria-controls',
  'aria-activedescendant',
  'aria-labelledby',
  'aria-label',
  'data-state',
  'class',
];

// The machine's attributes win over the author's; the handlers are bound with the names Vue uses, and the author's
// listeners run first.
const bound = computed(() => {
  const machine = ctx.parts.value.trigger;
  return mergeProps(
    themeAttrs.value.trigger,
    // An element that is not a button takes no `type` and no `disabled`, so it says its state itself.
    kind.value === 'non-native'
      ? { tabindex: machine.disabled ? -1 : 0, 'aria-disabled': machine.disabled ? 'true' : undefined }
      : {},
    omit(attrs, ...RESERVED),
    typedForKind(
      kind.value,
      toVueListeners(omit(machine, 'class', ...(kind.value === 'non-native' ? ['disabled'] : []))),
    ),
    { class: [machine.class, attrs.class] },
  );
});
// The machine's attributes win over an `asChild` child's own props.
const priorityAttrs = computed(() =>
  Object.keys(omit(ctx.parts.value.trigger, 'class', 'onClick', 'onKeyDown', 'onKeyUp')),
);
</script>

<template>
  <Primitive :ref="ctx.followTrigger" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot><TimePickerTriggerIcon /></slot>
  </Primitive>
</template>
