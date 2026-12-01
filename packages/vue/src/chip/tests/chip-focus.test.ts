// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, nextTick, ref, type Component, type Ref, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { ChipList } from '../../chip-list';
import { mountView, pick } from '../../internal/tests/mount-helpers';
import { Chip } from '../index';

afterEach(cleanup);

/** Waits for what the chip waits for: the update, the microtask of `focusout`, then the `nextTick` of its unmount. */
async function settle(): Promise<void> {
  await nextTick();
  await Promise.resolve();
  await nextTick();
}

/** What a row changes in the chips: the ones that are disabled, a button before them, a button after them. */
interface Row {
  readonly name: string;
  readonly disabled?: readonly string[];
  readonly selectable?: boolean;
  readonly chips: readonly string[];
  readonly before?: boolean;
  readonly after?: boolean;
  /** The chip that holds the focus, and what holds it: its remove button, or its toggle. */
  readonly from: string;
  readonly on?: 'remove' | 'toggle';
  /** The chip that goes (the author removes it). */
  readonly gone: string;
  /** The id of the element that has the focus at the end. */
  readonly focus: string;
}

const rows: readonly Row[] = [
  {
    name: 'the remove button of chip 1 of 3 moves to chip 2',
    chips: ['a', 'b', 'c'],
    from: 'a',
    gone: 'a',
    focus: 'b',
  },
  {
    name: 'the remove button of chip 2 of 3 moves to chip 3',
    chips: ['a', 'b', 'c'],
    from: 'b',
    gone: 'b',
    focus: 'c',
  },
  {
    name: 'the remove button of chip 3 of 3 moves to chip 2',
    chips: ['a', 'b', 'c'],
    from: 'c',
    gone: 'c',
    focus: 'b',
  },
  {
    name: 'a disabled next chip is skipped',
    chips: ['a', 'b', 'c'],
    disabled: ['b'],
    from: 'a',
    gone: 'a',
    focus: 'c',
  },
  {
    name: 'no chip with a button left moves to the tabbable before',
    chips: ['a', 'b', 'c'],
    disabled: ['a', 'c'],
    before: true,
    from: 'b',
    gone: 'b',
    focus: 'before',
  },
  {
    name: 'the only chip moves to the tabbable after',
    chips: ['a'],
    after: true,
    from: 'a',
    gone: 'a',
    focus: 'after',
  },
  {
    name: 'the toggle of a selectable chip moves to the next chip',
    chips: ['a', 'b'],
    selectable: true,
    from: 'a',
    on: 'toggle',
    gone: 'a',
    focus: 'b',
  },
];

/** A page with the chips of the row between two buttons; the author removes a chip with `gone`. */
function page(row: Row, kept: Ref<readonly string[]>): () => VNode[] {
  return () => [
    ...(row.before ? [h('button', { id: 'before' }, 'before')] : []),
    h(
      'div',
      { id: 'chips' },
      kept.value.map((name) =>
        h(
          Chip,
          {
            key: name,
            id: `chip-${name}`,
            removable: true,
            disabled: row.disabled?.includes(name),
            ...(row.selectable ? { defaultSelected: false } : {}),
            onRemove: () => (kept.value = kept.value.filter((other) => other !== name)),
          },
          () => name,
        ),
      ),
    ),
    ...(row.after ? [h('button', { id: 'after' }, 'after')] : []),
  ];
}

const focusables = (chip: string): { remove: HTMLElement; toggle: HTMLElement | null } => ({
  remove: pick(document.body, `#chip-${chip} .cck-chip__remove`),
  toggle: document.querySelector<HTMLElement>(`#chip-${chip} button.cck-chip__content-wrapper`),
});

/** The id of the element that has the focus: a chip button reports the id of its chip. */
const focused = (): string => {
  const active = document.activeElement as HTMLElement;
  return active.closest('.cck-chip')?.id.replace('chip-', '') ?? active.id;
};

describe('Chip focus after it leaves', () => {
  it.each(rows)('with $name', async (row) => {
    const kept = ref(row.chips);
    mountView(page(row, kept));
    const { remove, toggle } = focusables(row.from);
    (row.on === 'toggle' ? toggle : remove)?.focus();
    kept.value = kept.value.filter((name) => name !== row.gone);
    await settle();
    expect(focused()).toBe(row.focus);
  });

  it('moves focus when the remove button was clicked and the author removed the chip', async () => {
    const kept = ref(['a', 'b']);
    mountView(page({ name: '', chips: ['a', 'b'], from: 'a', gone: 'a', focus: 'b' }, kept));
    await userEvent.click(focusables('a').remove);
    expect(kept.value).toEqual(['b']);
    expect(focused()).toBe('b');
  });

  it('keeps the focus on the remove button when the author keeps the chip', async () => {
    mountView(() => h(Chip, { id: 'chip-a', removable: true }, () => 'a'));
    const { remove } = focusables('a');
    await userEvent.click(remove);
    expect(document.activeElement).toBe(remove);
  });

  it('leaves the focus alone when it is on another element while the chip leaves', async () => {
    const kept = ref(['a', 'b']);
    mountView(page({ name: '', chips: ['a', 'b'], before: true, from: 'a', gone: 'a', focus: 'before' }, kept));
    document.getElementById('before')?.focus();
    kept.value = ['b'];
    await settle();
    expect(document.activeElement).toBe(document.getElementById('before'));
  });

  it('leaves the focus alone after it moved out of the chip and back to the page body', async () => {
    const kept = ref(['a', 'b']);
    mountView(page({ name: '', chips: ['a', 'b'], from: 'a', gone: 'a', focus: 'b' }, kept));
    focusables('a').remove.focus();
    focusables('a').remove.blur();
    await settle();
    kept.value = ['b'];
    await settle();
    expect(document.activeElement).toBe(document.body);
  });

  it('moves no focus itself for a chip a Chip List renders: the text box takes it', async () => {
    const entries = ref<readonly string[]>(['a', 'b']);
    mountView(() =>
      h(ChipList as Component, {
        'aria-label': 'Tags',
        modelValue: entries.value,
        'onUpdate:modelValue': (next: readonly string[]) => (entries.value = next),
      }),
    );
    await userEvent.click(pick(document.body, '.cck-chip__remove'));
    expect(entries.value).toEqual(['b']);
    expect(document.activeElement).toBe(document.querySelector('input'));
  });
});
