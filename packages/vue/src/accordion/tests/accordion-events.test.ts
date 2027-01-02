// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, type PropType } from 'vue';
import { AccordionRoot } from '../index';
import { sectionView } from './fixtures';

afterEach(cleanup);

const List = defineComponent({
  props: {
    names: { type: Array as PropType<string[]>, default: () => ['a', 'b', 'c'] },
    root: { type: Object as PropType<Record<string, unknown>>, default: () => ({}) },
  },
  setup: (props) => () =>
    h(AccordionRoot, props.root, () =>
      props.names.map((name) => sectionView(name, name, () => `${name} body`, { key: name })),
    ),
});

const trigger = (name: string): HTMLElement => screen.getByRole('button', { name });
const openNames = (): (string | null)[] =>
  screen
    .getAllByRole('button')
    .filter((element) => element.getAttribute('aria-expanded') === 'true')
    .map((element) => element.textContent);

/** The changes that the root reports, and the props that collect them. */
function collect(props: Record<string, unknown>): { changes: unknown[]; root: Record<string, unknown> } {
  const changes: unknown[] = [];
  return { changes, root: { ...props, 'onUpdate:modelValue': (next: unknown) => changes.push(next) } };
}

describe('Accordion, what the parent writes is not reported', () => {
  it.each([
    { name: 'in the order of the items', modelValue: ['a', 'c'], type: 'multiple', open: ['a', 'c'] },
    { name: 'in another order', modelValue: ['c', 'a'], type: 'multiple', open: ['a', 'c'] },
    { name: 'with a value of no item', modelValue: ['x', 'a'], type: 'multiple', open: ['a'] },
    { name: 'in single mode', modelValue: 'b', type: 'single', open: ['b'] },
  ])('starts open from the value $name, without a report', async ({ modelValue, type, open }) => {
    const { changes, root } = collect({ modelValue, type });
    render(List, { props: { root } });
    await nextTick();
    expect(openNames()).toEqual(open);
    expect(changes).toEqual([]);
  });

  it('reports nothing when the value, its order or the items change', async () => {
    const { changes, root } = collect({ modelValue: ['a'] });
    const view = render(List, { props: { root } });
    await view.rerender({ root: { ...root, modelValue: ['b', 'c'] } });
    expect(openNames()).toEqual(['b', 'c']);
    await view.rerender({ root: { ...root, modelValue: ['c', 'b'] } });
    expect(openNames()).toEqual(['b', 'c']);
    await view.rerender({ names: ['c', 'b', 'a'] });
    expect(openNames()).toEqual(['c', 'b']);
    expect(changes).toEqual([]);
  });

  it('reports nothing when an open item leaves, and it is open again when it comes back', async () => {
    const { changes, root } = collect({ modelValue: ['a', 'c'] });
    const view = render(List, { props: { root } });
    await view.rerender({ names: ['a', 'b'] });
    expect(openNames()).toEqual(['a']);
    await view.rerender({ names: ['a', 'b', 'c'] });
    expect(openNames()).toEqual(['a', 'c']);
    expect(changes).toEqual([]);
  });

  it('opens an item that comes late and that the value names, without a report', async () => {
    const { changes, root } = collect({ modelValue: ['c'] });
    const view = render(List, { props: { names: ['a', 'b'], root } });
    expect(openNames()).toEqual([]);
    await view.rerender({ names: ['a', 'b', 'c'] });
    expect(openNames()).toEqual(['c']);
    expect(changes).toEqual([]);
  });
});

describe('Accordion, two clicks before a render', () => {
  const rows = [
    {
      name: 'multiple, two items',
      type: 'multiple',
      clicks: ['a', 'b'],
      changes: [['a'], ['a', 'b']],
      open: ['a', 'b'],
    },
    { name: 'multiple, one item twice', type: 'multiple', clicks: ['a', 'a'], changes: [['a'], []], open: [] },
    { name: 'single, two items', type: 'single', clicks: ['a', 'b'], changes: ['a', 'b'], open: ['b'] },
    { name: 'single, one item twice', type: 'single', clicks: ['a', 'a'], changes: ['a'], open: ['a'] },
    {
      name: 'single and collapsible, one item twice',
      type: 'single',
      collapsible: true,
      clicks: ['a', 'a'],
      changes: ['a', undefined],
      open: [],
    },
  ];
  it.each(rows)('$name: each click is reported once, from the newest state', async (row) => {
    const { changes, root } = collect({ type: row.type, collapsible: row.collapsible === true });
    render(List, { props: { root } });
    await nextTick();
    for (const name of row.clicks) trigger(name).click();
    await nextTick();
    expect(openNames()).toEqual(row.open);
    expect(changes).toEqual(row.changes);
  });

  it('reports the same item again when it opens, closes and opens', async () => {
    const { changes, root } = collect({ type: 'single', collapsible: true });
    render(List, { props: { root } });
    await nextTick();
    for (let click = 0; click < 3; click += 1) {
      trigger('a').click();
      await nextTick();
    }
    expect(openNames()).toEqual(['a']);
    expect(changes).toEqual(['a', undefined, 'a']);
  });

  it('closes and opens the item of `defaultValue`, and reports each change once', async () => {
    const { changes, root } = collect({ type: 'single', collapsible: true, defaultValue: 'a' });
    render(List, { props: { root } });
    await nextTick();
    trigger('a').click();
    await nextTick();
    expect(openNames()).toEqual([]);
    trigger('a').click();
    await nextTick();
    expect(openNames()).toEqual(['a']);
    expect(changes).toEqual([undefined, 'a']);
  });
});
