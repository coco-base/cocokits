// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref, type PropType } from 'vue';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '../index';

afterEach(cleanup);

const List = defineComponent({
  props: {
    tabs: { type: Array as PropType<string[]>, required: true },
    disabled: { type: Array as PropType<string[]>, default: () => [] },
    root: { type: Object as PropType<Record<string, unknown>>, default: () => ({}) },
  },
  setup: (props) => () =>
    h(TabsRoot, props.root, () => [
      h(TabsList, { 'aria-label': 'Tabs' }, () =>
        props.tabs.map((name) =>
          h(TabsTrigger, { key: name, value: name, disabled: props.disabled.includes(name) }, () => name),
        ),
      ),
      ...props.tabs.map((name) => h(TabsContent, { key: name, value: name }, () => `${name} panel`)),
    ]),
});

const selectedTabs = (): (string | null)[] =>
  screen
    .queryAllByRole('tab')
    .filter((element) => element.getAttribute('aria-selected') === 'true')
    .map((element) => element.textContent);
const shownPanels = (): (string | null)[] => screen.queryAllByRole('tabpanel').map((panel) => panel.textContent);
/** The report comes after the update, and its render after that. */
const settle = async (): Promise<void> => {
  await nextTick();
  await nextTick();
  await nextTick();
};

describe('Tabs, the selected tab is removed', () => {
  it.each([
    { name: 'the next tab', tabs: ['a', 'c'], disabled: [], selected: 'c' },
    { name: 'the next enabled tab', tabs: ['a', 'c', 'd'], disabled: ['c'], selected: 'd' },
    { name: 'the tab before, with none after', tabs: ['a'], disabled: [], selected: 'a' },
    { name: 'the tab before, with only disabled ones after', tabs: ['a', 'c'], disabled: ['c'], selected: 'a' },
    { name: 'the next tab, when one before goes too', tabs: ['c', 'd'], disabled: [], selected: 'c' },
    { name: 'the next tab, when one comes before', tabs: ['z', 'a', 'c'], disabled: [], selected: 'c' },
  ])('selects $name, shows its panel and reports it once', async ({ tabs, disabled, selected }) => {
    const changes: unknown[][] = [];
    const root = { defaultValue: 'b', 'onUpdate:modelValue': (...args: unknown[]) => changes.push(args) };
    const view = render(List, { props: { tabs: ['a', 'b', 'c', 'd'], root } });
    await settle();
    await view.rerender({ tabs, disabled });
    await settle();
    expect(selectedTabs()).toEqual([selected]);
    expect(shownPanels()).toEqual([`${selected} panel`]);
    expect(changes).toEqual([[selected]]);
  });

  it('reports it once when no value was given', async () => {
    const changes: unknown[] = [];
    const root = { 'onUpdate:modelValue': (value: unknown) => changes.push(value) };
    const view = render(List, { props: { tabs: ['a', 'b', 'c'], root } });
    await settle();
    expect(selectedTabs()).toEqual(['a']);
    await view.rerender({ tabs: ['b', 'c'] });
    await settle();
    expect(selectedTabs()).toEqual(['b']);
    expect(changes).toEqual(['b']);
  });

  it('moves nothing until the parent writes the new value, and asks once', async () => {
    const changes: unknown[] = [];
    const root = { modelValue: 'b', 'onUpdate:modelValue': (value: unknown) => changes.push(value) };
    const view = render(List, { props: { tabs: ['a', 'b', 'c'], root } });
    await settle();
    await view.rerender({ tabs: ['a', 'c'] });
    await settle();
    await view.rerender({ tabs: ['a', 'c'], root: { ...root } });
    await settle();
    expect(selectedTabs()).toEqual([]);
    expect(changes).toEqual(['c']);
    await view.rerender({ root: { ...root, modelValue: 'c' } });
    await settle();
    expect(selectedTabs()).toEqual(['c']);
    expect(changes).toEqual(['c']);
  });

  it('reports nothing when the app removes the tab and selects another one itself', async () => {
    const changes: unknown[] = [];
    const shown = ref(true);
    const value = ref('b');
    render(() =>
      h(List, {
        tabs: shown.value ? ['a', 'b', 'c'] : ['a', 'c'],
        root: { modelValue: value.value, 'onUpdate:modelValue': (next: unknown) => changes.push(next) },
      }),
    );
    await settle();
    shown.value = false;
    value.value = 'a';
    await settle();
    expect(selectedTabs()).toEqual(['a']);
    expect(changes).toEqual([]);
  });

  it('selects nothing and reports nothing with no enabled tab left, then the first enabled one', async () => {
    const changes: unknown[] = [];
    const root = { defaultValue: 'b', 'onUpdate:modelValue': (value: unknown) => changes.push(value) };
    const view = render(List, { props: { tabs: ['a', 'b'], disabled: ['a'], root } });
    await settle();
    await view.rerender({ tabs: ['a'] });
    await settle();
    expect(selectedTabs()).toEqual([]);
    expect(changes).toEqual([]);
    await view.rerender({ tabs: ['a', 'c'] });
    await settle();
    expect(selectedTabs()).toEqual(['c']);
    expect(changes).toEqual(['c']);
  });

  it('reports nothing when the last tab, another tab or the whole Tabs goes', async () => {
    const changes: unknown[] = [];
    const root = { defaultValue: 'b', 'onUpdate:modelValue': (value: unknown) => changes.push(value) };
    const view = render(List, { props: { tabs: ['a', 'b', 'c'], root } });
    await settle();
    await view.rerender({ tabs: ['b'] });
    await settle();
    expect(selectedTabs()).toEqual(['b']);
    await view.rerender({ tabs: [] });
    await settle();
    view.unmount();
    await settle();
    expect(changes).toEqual([]);
  });

  it('keeps a start value that names no tab, without a report', async () => {
    const changes: unknown[] = [];
    const root = { defaultValue: 'x', 'onUpdate:modelValue': (value: unknown) => changes.push(value) };
    render(List, { props: { tabs: ['a', 'b'], root } });
    await settle();
    expect(selectedTabs()).toEqual([]);
    expect(changes).toEqual([]);
  });
});
