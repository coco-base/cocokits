import { computed, mergeProps, useAttrs, type ComputedRef } from 'vue';
import { calendarAnatomy, type CalendarParts } from '@cocokits/machines/calendar';
import type { AsTag } from '@cocokits/vue-core';
import { useThemeAttrs } from '@cocokits/vue-core';
import { buttonPartKind } from '../internal/button-part';
import { omit } from '../internal/record';
import type { Component } from 'vue';
import { useCalendarContext } from './calendar.context';
import { priorityOf, toCalendarButtonProps, toCalendarVueProps } from './calendar-vue-props';

/** The parts of the machine that take no argument. */
type PlainPart = 'header' | 'prevTrigger' | 'nextTrigger' | 'viewTrigger' | 'viewTriggerIcon' | 'heading';

/** What a part template binds. */
export interface CalendarPartBinding {
  /** The attributes of the element: theme, the author's attrs, then the machine props. */
  readonly bound: ComputedRef<Record<string, unknown>>;
  /** The attributes that win over an `asChild` child. */
  readonly priority: ComputedRef<string[]>;
}

/**
 * The binding of a part that renders one element and takes no argument: the theme attributes, then the author's
 * attrs, then the machine props, which win, except the name: the author's `aria-label` renames a button. A button part
 * renders `type` and `disabled` only as a native button.
 *
 * @internal
 * @param part - The part of the anatomy.
 * @param name - The part name for the error message.
 * @param element - The `as` and `asChild` props of the part, for the kind of button.
 * @returns What the template binds.
 */
export function useCalendarPart(
  part: PlainPart,
  name: string,
  element?: () => { readonly as?: AsTag | Component | undefined; readonly asChild?: boolean | undefined },
): CalendarPartBinding {
  const ctx = useCalendarContext(name);
  const themeAttrs = useThemeAttrs(calendarAnatomy);
  const attrs = useAttrs();
  const bound = computed(() => {
    const machine: CalendarParts[PlainPart] = ctx.parts.value[part];
    const own = element?.();
    const ours =
      part === 'prevTrigger' || part === 'nextTrigger' || part === 'viewTrigger'
        ? toCalendarButtonProps(buttonPartKind(own?.as, own?.asChild), machine)
        : toCalendarVueProps(machine);
    return mergeProps(
      themeAttrs.value[part],
      attrs,
      attrs['aria-label'] === undefined ? ours : omit(ours, 'aria-label'),
    );
  });
  return { bound, priority: computed(() => priorityOf(omit(bound.value, 'aria-label'))) };
}
