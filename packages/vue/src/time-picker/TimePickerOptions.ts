import { computed, defineComponent, h, mergeProps, type VNode } from 'vue';
import { timePickerAnatomy } from '@cocokits/machines/time-picker';
import { useThemeAttrs } from '@cocokits/vue-core';
import { toVueListeners } from '../internal/listeners';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useTimePickerContext } from './time-picker.context';

/**
 * The options of the list: one `option` for each item, with its selected mark and its text. The handlers of the
 * machine get the native events. Not exported from any entry point.
 *
 * @internal
 */
export const TimePickerOptions = defineComponent({
  name: 'CckTimePickerOptions',
  setup() {
    const ctx = useTimePickerContext('TimePickerContent');
    const themeAttrs = useThemeAttrs(timePickerAnatomy);
    const indicatorIcon = usePartIcon(timePickerAnatomy.block, 'optionIndicator');
    const items = computed(() => ctx.state.value.items);
    return (): VNode[] =>
      items.value.map((item) => {
        const option = ctx.parts.value.option(item);
        const selected = option['data-selected'] !== undefined;
        const indicator = ctx.parts.value.optionIndicator;
        return h('div', { key: item.key, ...mergeProps(themeAttrs.value.option, toVueListeners(option)) }, [
          h(
            'span',
            mergeProps(themeAttrs.value.optionIndicator, toVueListeners(indicator)),
            selected ? [h(SvgIcon, { iconName: indicatorIcon.value })] : [],
          ),
          h('span', mergeProps(themeAttrs.value.optionContent, toVueListeners(ctx.parts.value.optionContent)), [
            item.label,
          ]),
        ]);
      });
  },
});
