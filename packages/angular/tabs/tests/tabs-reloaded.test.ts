import { signal, type WritableSignal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckTabsImports, type CckTabChangeEvent } from '../index';

interface Item {
  readonly name: string;
}

interface View {
  readonly index: WritableSignal<number | null>;
  /** The name and the position of every `selectedTabChange`. */
  readonly changes: [string, number][];
  /** Draws a tab for each name, every one from a new object, as after a new request. */
  readonly load: (names: readonly string[], index?: number) => Promise<void>;
}

const LABELS = {
  value: '<cck-tab [value]="item.name" [label]="item.name">{{ item.name }} panel</cck-tab>',
  label: '<cck-tab [label]="item.name">{{ item.name }} panel</cck-tab>',
  template: '<cck-tab><ng-template cckTabLabel>{{ item.name }}</ng-template>{{ item.name }} panel</cck-tab>',
};

async function show(
  names: readonly string[],
  index: number | null,
  named: keyof typeof LABELS = 'value',
): Promise<View> {
  const toItems = (list: readonly string[]): Item[] => list.map((name) => ({ name }));
  const items = signal(toItems(names));
  const view = { index: signal(index), changes: [] as [string, number][] };
  const { fixture } = await render(
    `<cck-tabs aria-label="Tabs" [(selectedIndex)]="index" (selectedTabChange)="report($event)">
      @for (item of items(); track item) { ${LABELS[named]} }
    </cck-tabs>`,
    {
      imports: [...CckTabsImports],
      componentProperties: {
        items,
        index: view.index,
        report: ({ value, index: position }: CckTabChangeEvent) => view.changes.push([value ?? '', position]),
      },
    },
  );
  await fixture.whenStable();
  return {
    ...view,
    load: async (list, next) => {
      items.set(toItems(list));
      if (next !== undefined) view.index.set(next);
      fixture.detectChanges();
      await fixture.whenStable();
    },
  };
}

const selectedTabs = (): string[] =>
  screen
    .queryAllByRole('tab')
    .filter((element) => element.getAttribute('aria-selected') === 'true')
    .map((element) => element.textContent.trim());
const shownPanels = (): string[] => screen.queryAllByRole('tabpanel').map((panel) => panel.textContent.trim());

describe('Tabs, every tab is made again', () => {
  it.each(['value', 'label', 'template'] as const)(
    'keeps the selected tab and reports nothing, known by its %s',
    async (named) => {
      const view = await show(['a', 'b', 'c'], 1, named);
      await view.load(['a', 'b', 'c']);
      expect(selectedTabs()).toEqual(['b']);
      expect(shownPanels()).toEqual(['b panel']);
      expect(view.index()).toBe(1);
      expect(view.changes).toEqual([]);
    },
  );

  it('finds the selected tab at its new position', async () => {
    const view = await show(['a', 'b', 'c'], 1);
    await view.load(['z', 'a', 'b']);
    expect(selectedTabs()).toEqual(['b']);
    expect(view.index()).toBe(2);
    expect(view.changes).toEqual([]);
  });

  it('keeps the selected tab when the list was empty in between', async () => {
    const view = await show(['a', 'b', 'c'], 1);
    await view.load([]);
    expect(selectedTabs()).toEqual([]);
    await view.load(['a', 'b', 'c']);
    expect(selectedTabs()).toEqual(['b']);
    expect(view.index()).toBe(1);
    expect(view.changes).toEqual([]);
  });

  it('reports the next tab when the selected one does not come back', async () => {
    const view = await show(['a', 'b', 'c'], 1);
    await view.load(['a', 'c']);
    expect(selectedTabs()).toEqual(['c']);
    expect(view.index()).toBe(1);
    expect(view.changes).toEqual([['c', 1]]);
  });

  it.each([1, null])('reports the first tab when none of the old ones comes back, started with %s', async (index) => {
    const view = await show(['a', 'b', 'c'], index);
    await view.load([]);
    await view.load(['x', 'y']);
    expect(selectedTabs()).toEqual(['x']);
    expect(view.changes).toEqual([['x', 0]]);
  });

  it('selects the position of the app when the tabs come later', async () => {
    const view = await show([], 1);
    await view.load(['a', 'b', 'c']);
    expect(selectedTabs()).toEqual(['b']);
    expect(view.index()).toBe(1);
    expect(view.changes).toEqual([]);
  });

  it('selects a tab that the app adds and selects in one update', async () => {
    const view = await show(['a'], 0);
    await view.load(['a', 'b'], 1);
    expect(selectedTabs()).toEqual(['b']);
    expect(view.index()).toBe(1);
    expect(view.changes).toEqual([]);
  });
});

describe('Tabs, a tab is added', () => {
  it('selects it when the app selects it in the same update', async () => {
    const names = signal(['a']);
    const index = signal(0);
    const { fixture } = await render(
      `<cck-tabs aria-label="Tabs" [(selectedIndex)]="index">
        @for (name of names(); track name) { <cck-tab [label]="name">{{ name }} panel</cck-tab> }
      </cck-tabs>`,
      { imports: [...CckTabsImports], componentProperties: { names, index } },
    );
    await fixture.whenStable();
    names.set(['a', 'b']);
    index.set(1);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(selectedTabs()).toEqual(['b']);
    expect(index()).toBe(1);
  });
});
