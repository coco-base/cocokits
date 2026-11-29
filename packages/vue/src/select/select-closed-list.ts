import { defineComponent, provide } from 'vue';
import { SELECT_CLOSED_KEY } from './select.context';

/**
 * Wraps the list of a closed Select, which is held off the document: the parts inside know it through
 * `SELECT_CLOSED_KEY` and tell the Root only their text.
 *
 * @internal
 */
export const SelectClosedList = defineComponent({
  name: 'CckSelectClosedList',
  setup(_props, { slots }) {
    provide(SELECT_CLOSED_KEY, true);
    return () => slots.default?.();
  },
});
