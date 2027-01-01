import { computed, defineComponent, h, provide } from 'vue';
import { SELECT_HOST_KEY } from '../internal/select-host';
import {
  SelectContent,
  SelectIcon,
  SelectItem,
  SelectItemText,
  SelectRoot,
  SelectTrigger,
  SelectValue,
} from '../select';
import { usePaginatorContext } from './paginator.context';

/**
 * The inside of the PageSize part: the Select that picks the size, or the size as text with fewer than two options.
 *
 * @internal
 */
export const PaginatorPageSizeSelect = defineComponent({
  name: 'CckPaginatorPageSizeSelect',
  setup() {
    const { view, pickPageSize } = usePaginatorContext('PaginatorPageSize');
    // The paginator keeps the size, and a form reset leaves it as it is.
    provide(SELECT_HOST_KEY, { value: computed(() => view.value.pageSize) });
    const items = computed(() =>
      view.value.pageSizeOptions.map((value) => ({ value, label: view.value.format(value) })),
    );
    return () => {
      const { pageSize, pageSizeOptions, disabled, labels, format } = view.value;
      if (pageSizeOptions.length < 2) return format(pageSize);
      return h(
        SelectRoot,
        {
          modelValue: pageSize,
          items: items.value,
          disabled,
          'onUpdate:modelValue': (value: unknown) => {
            if (typeof value === 'number') pickPageSize(value);
          },
        },
        () => [
          h(SelectTrigger, { 'aria-label': labels.pageSize }, () => [h(SelectValue), h(SelectIcon)]),
          h(SelectContent, null, () =>
            items.value.map((item) =>
              h(SelectItem, { key: item.value, value: item.value }, () => h(SelectItemText, null, () => item.label)),
            ),
          ),
        ],
      );
    };
  },
});
