import { signal, type WritableSignal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckAccordionImports } from '../index';

const trigger = (name: string): HTMLElement => screen.getByRole('button', { name });
const openNames = (): string[] =>
  screen
    .getAllByRole('button')
    .filter((element) => element.getAttribute('aria-expanded') === 'true')
    .map((element) => element.textContent.trim());

interface View {
  readonly names: WritableSignal<readonly string[]>;
  readonly value: WritableSignal<readonly string[]>;
  /** Every `valueChange` of the accordion. */
  readonly changes: (readonly string[])[];
  /** Every `opened` and `closed` of the items. */
  readonly itemEvents: string[];
  readonly settle: () => Promise<void>;
}

interface Options {
  readonly names?: readonly string[];
  readonly value?: readonly string[];
  /** The attributes of the accordion. */
  readonly attributes?: string;
}

async function show({ names = ['a', 'b', 'c'], value = [], attributes = 'multi' }: Options): Promise<View> {
  const view = {
    names: signal(names),
    value: signal(value),
    changes: [] as (readonly string[])[],
    itemEvents: [] as string[],
  };
  const { fixture } = await render(
    `<cck-accordion ${attributes} [value]="value()" (valueChange)="changes.push($event)">
      @for (name of names(); track name) {
        <cck-accordion-item
          [label]="name"
          [value]="name"
          (opened)="itemEvents.push(name + ' opened')"
          (closed)="itemEvents.push(name + ' closed')"
          >{{ name }} body</cck-accordion-item
        >
      }
    </cck-accordion>`,
    { imports: [...CckAccordionImports], componentProperties: view },
  );
  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return { ...view, settle };
}

describe('Accordion, what the parent writes is not reported', () => {
  it.each([
    { name: 'in the order of the items', value: ['a', 'c'], attributes: 'multi', open: ['a', 'c'] },
    { name: 'in another order', value: ['c', 'a'], attributes: 'multi', open: ['a', 'c'] },
    { name: 'with a value of no item', value: ['x', 'a'], attributes: 'multi', open: ['a'] },
    { name: 'in single mode', value: ['b'], attributes: '', open: ['b'] },
  ])('starts open from the value $name, without a report', async ({ value, attributes, open }) => {
    const view = await show({ value, attributes });
    expect(openNames()).toEqual(open);
    expect(view.changes).toEqual([]);
    expect(view.itemEvents).toEqual([]);
  });

  it('starts open from the value with items that are written one by one, without a report', async () => {
    const changes: unknown[] = [];
    await render(
      `<cck-accordion [value]="['b']" (valueChange)="changes.push($event)">
        <cck-accordion-item label="a" value="a">a</cck-accordion-item>
        <cck-accordion-item label="b" value="b">b</cck-accordion-item>
      </cck-accordion>`,
      { imports: [...CckAccordionImports], componentProperties: { changes } },
    );
    expect(openNames()).toEqual(['b']);
    expect(changes).toEqual([]);
  });

  it('starts with an item that is open by its own `expanded`, without a report', async () => {
    const changes: unknown[] = [];
    await render(
      `<cck-accordion (valueChange)="changes.push($event)">
        <cck-accordion-item label="a" value="a" [expanded]="true">a</cck-accordion-item>
      </cck-accordion>`,
      { imports: [...CckAccordionImports], componentProperties: { changes } },
    );
    expect(openNames()).toEqual(['a']);
    expect(changes).toEqual([]);
  });

  it('follows another value of the parent, without a report', async () => {
    const view = await show({ value: ['a'] });
    view.value.set(['b', 'c']);
    await view.settle();
    expect(openNames()).toEqual(['b', 'c']);
    expect(view.changes).toEqual([]);
    expect(view.itemEvents).toEqual([]);
  });

  it('follows another value of the parent in single mode, without a report', async () => {
    const view = await show({ value: ['a'], attributes: '' });
    view.value.set(['b']);
    await view.settle();
    expect(openNames()).toEqual(['b']);
    expect(view.changes).toEqual([]);
    expect(view.itemEvents).toEqual([]);
  });

  it('reports nothing when the same values come in another order', async () => {
    const view = await show({ value: ['a', 'c'] });
    view.value.set(['c', 'a']);
    await view.settle();
    expect(openNames()).toEqual(['a', 'c']);
    expect(view.changes).toEqual([]);
  });

  it('reports nothing when the items change their order', async () => {
    const view = await show({ value: ['a', 'c'] });
    view.names.set(['c', 'b', 'a']);
    await view.settle();
    expect(openNames()).toEqual(['c', 'a']);
    expect(view.changes).toEqual([]);
  });

  it('reports nothing when an open item leaves, and it is open again when it comes back', async () => {
    const view = await show({ value: ['a', 'c'] });
    view.names.set(['a', 'b']);
    await view.settle();
    expect(openNames()).toEqual(['a']);
    expect(view.changes).toEqual([]);
    view.names.set(['a', 'b', 'c']);
    await view.settle();
    expect(openNames()).toEqual(['a', 'c']);
    expect(view.changes).toEqual([]);
  });

  it('opens an item that comes late and that the value names, without a report', async () => {
    const view = await show({ names: ['a', 'b'], value: ['c'] });
    expect(openNames()).toEqual([]);
    view.names.set(['a', 'b', 'c']);
    await view.settle();
    expect(openNames()).toEqual(['c']);
    expect(view.changes).toEqual([]);
    expect(view.itemEvents).toEqual([]);
  });
});

describe('Accordion, two clicks before a render', () => {
  const rows = [
    { name: 'multiple, two items', attributes: 'multi', clicks: ['a', 'b'], changes: [['a'], ['a', 'b']] },
    { name: 'multiple, one item twice', attributes: 'multi', clicks: ['a', 'a'], changes: [['a'], []] },
    { name: 'single, two items', attributes: '', clicks: ['a', 'b'], changes: [['a'], ['b']] },
    { name: 'single, one item twice', attributes: '', clicks: ['a', 'a'], changes: [['a']] },
    {
      name: 'single and collapsible, one item twice',
      attributes: 'collapsible',

      clicks: ['a', 'a'],
      changes: [['a'], []],
    },
  ];
  it.each(rows)('$name: works from the newest state, and the last report is right', async (row) => {
    const view = await show({ attributes: row.attributes });
    for (const name of row.clicks) trigger(name).click();
    await view.settle();
    const open = row.changes.at(-1) ?? [];
    expect(openNames()).toEqual(open);
    expect(view.changes.at(-1) ?? []).toEqual(open);
  });

  it.each(rows)('$name: reports each click once, before the click returns', async (row) => {
    const view = await show({ attributes: row.attributes });
    for (const name of row.clicks) trigger(name).click();
    expect(view.changes).toEqual(row.changes);
    await view.settle();
    expect(view.changes).toEqual(row.changes);
  });

  it('reports the same item again when it opens, closes and opens', async () => {
    const view = await show({ attributes: 'collapsible' });
    for (let click = 0; click < 3; click += 1) {
      trigger('a').click();
      await view.settle();
    }
    expect(openNames()).toEqual(['a']);
    expect(view.changes).toEqual([['a'], [], ['a']]);
  });

  it('closes the item that the parent opened and keeps open, and reports it once', async () => {
    const view = await show({ attributes: 'collapsible' });
    view.value.set(['a']);
    await view.settle();
    view.changes.length = 0;
    trigger('a').click();
    await view.settle();
    expect(openNames()).toEqual([]);
    expect(view.changes).toEqual([[]]);
  });
});
