<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { datePickerAnatomy, getContentProps } from '@cocokits/machines/date-picker';
import { useThemeAttrs } from '@cocokits/vue-core';
import { focusTabStop } from '../internal/calendar-focus-stop';
import { omit, withoutEmptyName } from '../internal/record';
import { PopoverContent } from '../popover';
import { usePopoverContext } from '../internal/popover-context';
import DatePickerCalendar from './DatePickerCalendar.vue';
import { useDatePickerContext } from './date-picker.context';
import type { DatePickerContentEmits, DatePickerContentProps } from './date-picker-parts.types';

defineOptions({ name: 'CckDatePickerContent', inheritAttrs: false });

// Unset, these take the config of the Popover, except `align`: the popup lines up with the start of the box.
const props = withDefaults(defineProps<DatePickerContentProps>(), {
  side: undefined,
  align: 'start',
  reference: undefined,
  forceMount: false,
  sideOffset: undefined,
  alignOffset: undefined,
  avoidCollisions: undefined,
  collisionPadding: undefined,
  sticky: undefined,
  hideWhenDetached: undefined,
  collisionBoundary: undefined,
  updatePositionStrategy: undefined,
  arrowPadding: undefined,
  hideShiftedArrow: undefined,
  sideFlip: undefined,
  alignFlip: undefined,
  prioritizePosition: undefined,
  disableUpdateOnLayoutShift: undefined,
  as: 'div',
  asChild: false,
});
const emit = defineEmits<DatePickerContentEmits>();
defineSlots<{
  /**
   * The content of the popup. When not set, it shows the `DatePickerCalendar`. Write the `DatePickerCalendar` first,
   * then your own content, such as a `PopoverClose` button.
   *
   * @example
   * <DatePickerContent>
   *   <DatePickerCalendar />
   *   <PopoverClose>Done</PopoverClose>
   * </DatePickerContent>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const ctx = useDatePickerContext('DatePickerContent');
const popover = usePopoverContext('DatePickerContent');
const themeAttrs = useThemeAttrs(datePickerAnatomy);
// The popup adds its class and its name to the Popover content, which brings the role, `aria-modal` and `data-*`.
const bound = computed(() => {
  const { class: own, 'aria-label': label } = getContentProps(ctx.machine.value);
  return mergeProps(themeAttrs.value.content, omit(attrs, 'class'), {
    class: [own, attrs.class],
    'aria-label': withoutEmptyName(attrs)['aria-label'] ?? label,
    onFocusin: ctx.onContentFocusin,
    onFocusout: ctx.onContentFocusout,
  });
});
const reference = computed(() => props.reference ?? ctx.anchor.value);

function onOpenAutoFocus(event: Event): void {
  emit('openAutoFocus', event);
  // The focused day, in place of the first control of the popup. A content with no day keeps the first control.
  if (!event.defaultPrevented && focusTabStop(popover.contentElement.value)) event.preventDefault();
}
function onCloseAutoFocus(event: Event): void {
  emit('closeAutoFocus', event);
  // The Popover returns the focus right after this event.
  queueMicrotask(ctx.onContentClosed);
}
</script>

<template>
  <PopoverContent
    v-bind="{ ...props, reference, ...bound }"
    @escape-key-down="emit('escapeKeyDown', $event)"
    @pointer-down-outside="emit('pointerDownOutside', $event)"
    @focus-outside="emit('focusOutside', $event)"
    @interact-outside="emit('interactOutside', $event)"
    @open-auto-focus="onOpenAutoFocus"
    @close-auto-focus="onCloseAutoFocus"
  >
    <slot><DatePickerCalendar /></slot>
  </PopoverContent>
</template>
