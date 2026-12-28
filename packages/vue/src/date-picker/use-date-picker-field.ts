import { computed, mergeProps, onBeforeUnmount, useAttrs, type ComputedRef } from 'vue';
import {
  datePickerAnatomy,
  getFieldContext,
  getFieldProps,
  type DatePickerPosition,
} from '@cocokits/machines/date-picker';
import { toCalendarDate, toLocaleCalendar } from '@cocokits/cdk/date';
import { useThemeAttrs } from '@cocokits/vue-core';
import { toVueListeners } from '../internal/listeners';
import { omit } from '../internal/record';
import { provideSegmentedField, useSegmentedField } from '../internal/segmented-field';
import type { SegmentedFieldBase, SegmentedFieldHandle } from '../internal/segmented-field.types';
import { useDatePickerContext } from './date-picker.context';

/** The attributes the machine owns on the field; an author's value can never replace them. */
const FIELD_RESERVED = ['id', 'role', 'data-position', 'aria-label'];

/** What a Field part draws from. */
export interface DatePickerField {
  /** The segment engine of this field. */
  readonly handle: SegmentedFieldHandle;
  /** The attributes of the field element. */
  readonly bound: ComputedRef<Record<string, unknown>>;
}

/**
 * The engine of one field: one segment engine, bound to its side of the picker's value. The field tells the root that
 * it exists and gives its handle to the segments below.
 *
 * @internal
 * @param position - The side the field holds.
 * @returns The handle and the attributes of the element.
 */
export function useDatePickerField(position: DatePickerPosition): DatePickerField {
  const attrs = useAttrs();
  const ctx = useDatePickerContext('DatePickerField');
  const themeAttrs = useThemeAttrs(datePickerAnatomy);
  const handle = useSegmentedField({
    componentName: ctx.range ? 'DateRangePicker' : 'DatePicker',
    model: ctx.sideModel(position),
    form: () => undefined,
    groupIds: () => ctx.machine.value.field?.ids,
    // The engine tracks the value, the id of the field, its focus and the form field itself.
    context: () =>
      ({
        ...omit(getFieldContext(ctx.machine.value, position), 'value', 'generatedId', 'field', 'focused'),
        ariaDescribedBy: ctx.describedBy.value,
      }) as SegmentedFieldBase,
    // With a month or year field the picker reports the first day of the period, so the same period is the same value.
    isSameValue: (shown, next) => {
      if (shown === null || next === null) return shown === next;
      const { units } = getFieldContext(ctx.machine.value, position);
      if (units.includes('day')) return shown.getTime() === next.getTime();
      const [a, b] = [shown, next].map((date) => toLocaleCalendar(toCalendarDate(date), ctx.machine.value.locale));
      return a.year === b.year && (!units.includes('month') || a.month === b.month);
    },
    ...ctx.fieldHooks(position),
  });
  provideSegmentedField(handle);
  onBeforeUnmount(ctx.registerField(position, handle));
  const bound = computed(() => {
    // Leaving one field runs its own leave rule: only its focus handlers are taken from the engine. The press rule is
    // the picker's: its first segment is the first of the whole picker.
    const { onFocusin, onFocusout } = handle.rootBound({}, {});
    return mergeProps(
      omit(attrs, 'class', ...FIELD_RESERVED),
      themeAttrs.value.field,
      omit(toVueListeners(getFieldProps(ctx.machine.value, position)), 'class'),
      { onFocusin, onFocusout },
      { class: [datePickerAnatomy.classes.field, attrs.class] },
    );
  });
  return { handle, bound };
}
