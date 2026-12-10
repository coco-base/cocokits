import { defineComponent, h, ref, type PropType, type Ref } from 'vue';
import { Chip } from '../../chip';
import { ChipList, type ChipListEntry } from '../index';

const textOf = (entry: ChipListEntry): string => (typeof entry === 'string' ? entry : entry.value);

/** What a test reads from the written list. */
export interface WrittenHandle {
  readonly values: Ref<ChipListEntry[]>;
  readonly changes: ChipListEntry[][];
  readonly events: string[];
}

/**
 * A list the parent binds with one written chip per value. `chip` gives the props of each chip; `listProps` go on the
 * list. The handle of the last mount is in `last`.
 */
export const last: { current: WrittenHandle | undefined } = { current: undefined };

export const Written = defineComponent({
  props: {
    initial: { type: Array as PropType<ChipListEntry[]>, default: () => [] },
    chip: {
      type: Function as PropType<(entry: ChipListEntry, index: number) => Record<string, unknown>>,
      default: () => ({ removable: true }),
    },
    listProps: { type: Object as PropType<Record<string, unknown>>, default: () => ({}) },
  },
  setup(props) {
    const values = ref<ChipListEntry[]>([...props.initial]);
    const handle: WrittenHandle = { values, changes: [], events: [] };
    last.current = handle;
    return () =>
      h(
        ChipList,
        {
          'aria-label': 'Tags',
          ...props.listProps,
          modelValue: values.value,
          'onUpdate:modelValue': (next: ChipListEntry[]) => {
            handle.changes.push(next);
            handle.events.push('change');
            values.value = next;
          },
        },
        () =>
          values.value.map((entry, index) =>
            h(
              Chip,
              {
                key: index,
                ...props.chip(entry, index),
                onRemove: () => handle.events.push(`remove:${textOf(entry)}`),
              },
              () => textOf(entry),
            ),
          ),
      );
  },
});

/** The chips of the list, in order. */
export const chipElements = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('.cck-chip-list > .cck-chip'),
];

/** The remove button of the chip with this text. */
export function removeOf(text: string): HTMLButtonElement {
  const chip = chipElements().find(
    (element) => element.querySelector('.cck-chip__content-wrapper')?.textContent === text,
  );
  const button = chip?.querySelector<HTMLButtonElement>('.cck-chip__remove');
  if (!button) throw new Error(`No remove button for ${text}.`);
  return button;
}
