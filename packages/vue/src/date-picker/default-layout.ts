import { h, type VNode } from 'vue';
import DatePickerContent from './DatePickerContent.vue';
import DatePickerField from './DatePickerField.vue';
import DatePickerSeparator from './DatePickerSeparator.vue';
import DatePickerTrigger from './DatePickerTrigger.vue';

/**
 * What a root draws when it has no content: the field (two, with the separator, in a range picker), the trigger and
 * the popup. Writing these parts out gives the same markup. Built with `h`, so a Date picker has no placeholder
 * comment where the separator would be.
 *
 * @internal
 * @param props - `range` is `true` for the Date range picker.
 * @returns The nodes of the layout.
 */
export function DatePickerDefaultLayout(props: { readonly range: boolean }): VNode[] {
  return [
    h(DatePickerField, { position: 'start' }),
    ...(props.range ? [h(DatePickerSeparator), h(DatePickerField, { position: 'end' })] : []),
    h(DatePickerTrigger),
    h(DatePickerContent),
  ];
}
