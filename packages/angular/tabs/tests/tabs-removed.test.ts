import { signal, type WritableSignal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckTabsImports, type CckTabChangeEvent } from '../index';

interface View {
  readonly tabs: WritableSignal<string[]>;
  readonly disabled: WritableSignal<string[]>;
  readonly index: WritableSignal<number | null>;
  /** Every `selectedTabChange`, as its value and position. */
  readonly changes: [string | undefined, number][];
  readonly settle: () => Promise<void>;
  readonly destroy: () => void;
}

async function show(tabs: string[], index: number | null, disabled: string[] = []): Promise<View> {
  const view = {
    tabs: signal(tabs),
    disabled: signal(disabled),
    index: signal(index),
    changes: [] as [string | undefined, number][],
  };
  const { fixture } = await render(
    `<cck-tabs aria-label="Tabs" [(selectedIndex)]="index" (selectedTabChange)="report($event)">
      @for (name of tabs(); track name) {
        <cck-tab [label]="name" [value]="name" [disabled]="disabled().includes(name)">{{ name }} panel</cck-tab>
      }
    </cck-tabs>`,
    {
      imports: [...CckTabsImports],
      componentProperties: {
        ...view,
        report: ({ value, index: position }: CckTabChangeEvent) => view.changes.push([value, position]),
      },
    },
  );
  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return {
    ...view,
    settle,
    destroy: () => {
      fixture.destroy();
    },
  };
}

const selectedTabs = (): string[] =>
  screen
    .queryAllByRole('tab')
    .filter((element) => element.getAttribute('aria-selected') === 'true')
    .map((element) => element.textContent.trim());
const shownPanels = (): string[] => screen.queryAllByRole('tabpanel').map((panel) => panel.textContent.trim());

describe('Tabs, the selected tab is removed', () => {
  it.each([
    { name: 'the next tab', tabs: ['a', 'c'], disabled: [], selected: 'c', position: 1 },
    { name: 'the next enabled tab', tabs: ['a', 'c', 'd'], disabled: ['c'], selected: 'd', position: 2 },
    { name: 'the tab before, with none after', tabs: ['a'], disabled: [], selected: 'a', position: 0 },
    {
      name: 'the tab before, with only disabled ones after',
      tabs: ['a', 'c'],
      disabled: ['c'],
      selected: 'a',
      position: 0,
    },
    { name: 'the next tab, when one before goes too', tabs: ['c', 'd'], disabled: [], selected: 'c', position: 0 },
    { name: 'the next tab, when one comes before', tabs: ['z', 'a', 'c'], disabled: [], selected: 'c', position: 2 },
  ])('selects $name, shows its panel and reports it once', async ({ tabs, disabled, selected, position }) => {
    const view = await show(['a', 'b', 'c', 'd'], 1);
    view.disabled.set(disabled);
    view.tabs.set(tabs);
    await view.settle();
    expect(selectedTabs()).toEqual([selected]);
    expect(shownPanels()).toEqual([`${selected} panel`]);
    expect(view.index()).toBe(position);
    expect(view.changes).toEqual([[selected, position]]);
  });

  it('reports it once when no position was given, and the position stays null', async () => {
    const view = await show(['a', 'b', 'c'], null);
    expect(selectedTabs()).toEqual(['a']);
    view.tabs.set(['b', 'c']);
    await view.settle();
    expect(selectedTabs()).toEqual(['b']);
    expect(view.changes).toEqual([['b', 0]]);
    expect(view.index()).toBeNull();
  });

  it('reports nothing when the app removes the tab and selects another one itself', async () => {
    const view = await show(['a', 'b', 'c'], 1);
    view.tabs.set(['a', 'c']);
    view.index.set(0);
    await view.settle();
    expect(selectedTabs()).toEqual(['a']);
    expect(view.changes).toEqual([]);
  });

  it('selects nothing and reports nothing with no enabled tab left, then the first enabled one', async () => {
    const view = await show(['a', 'b'], 1, ['a']);
    view.tabs.set(['a']);
    await view.settle();
    expect(selectedTabs()).toEqual([]);
    expect(view.changes).toEqual([]);
    view.tabs.set(['a', 'c']);
    await view.settle();
    expect(selectedTabs()).toEqual(['c']);
    expect(view.changes).toEqual([['c', 1]]);
  });

  it('reports nothing when the last tab, another tab or the whole Tabs goes', async () => {
    const view = await show(['a', 'b', 'c'], 1);
    view.tabs.set(['b']);
    await view.settle();
    expect(selectedTabs()).toEqual(['b']);
    view.tabs.set([]);
    await view.settle();
    view.destroy();
    expect(view.changes).toEqual([]);
  });
});
