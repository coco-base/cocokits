import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckAccordionImports } from '../index';
import { bootstrapOnClient, renderOnServer } from './fixtures';

const trigger = (name: string): HTMLElement => screen.getByRole('button', { name });
const openNames = (): string[] =>
  screen
    .getAllByRole('button')
    .filter((element) => element.getAttribute('aria-expanded') === 'true')
    .map((element) => element.textContent.trim());

/** Both bindings of the page: the list of the accordion, and the state of two items. */
@Component({
  imports: [CckAccordionImports],
  template: `
    <cck-accordion [collapsible]="true" [multi]="multi()" [(value)]="value" (valueChange)="log.push('value ' + $event)">
      <cck-accordion-item
        label="a"
        value="a"
        [(expanded)]="a"
        (opened)="log.push('a opened')"
        (closed)="log.push('a closed')"
        >a body</cck-accordion-item
      >
      <cck-accordion-item
        label="b"
        value="b"
        [(expanded)]="b"
        (opened)="log.push('b opened')"
        (closed)="log.push('b closed')"
        >b body</cck-accordion-item
      >
      @if (late(); as late) {
        <cck-accordion-item label="c" value="c" [expanded]="late.expanded">c body</cck-accordion-item>
      }
      <cck-accordion-item label="d">d body</cck-accordion-item>
    </cck-accordion>
  `,
})
class Page {
  static start: { value: string[]; multi: boolean } = { value: [], multi: true };
  readonly multi = signal(Page.start.multi);
  readonly value = signal<readonly string[]>(Page.start.value);
  readonly a = signal(false);
  readonly b = signal(false);
  readonly late = signal<{ readonly expanded: boolean } | null>(null);
  readonly log: string[] = [];
}

async function show(value: string[], multi: boolean): Promise<{ page: Page; settle: () => Promise<void> }> {
  Page.start = { value, multi };
  const { fixture } = await render(Page);
  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return { page: fixture.componentInstance, settle };
}

/** One item is in a loop, so its inputs come later than those of the others. */
@Component({
  selector: 'app-root',
  imports: [CckAccordionImports],
  template: `
    <cck-accordion multi [value]="value" (valueChange)="changes.push($event)">
      @for (name of names; track name) {
        <cck-accordion-item [label]="name" [value]="name">{{ name }} body</cck-accordion-item>
      }
    </cck-accordion>
    <cck-accordion [value]="['y']" (valueChange)="changes.push($event)">
      <cck-accordion-item label="x" value="x">x body</cck-accordion-item>
      <cck-accordion-item label="y" value="y">y body</cck-accordion-item>
    </cck-accordion>
  `,
})
class ServerPage {
  readonly names = ['a', 'b', 'c'];
  readonly value = ['c', 'b'];
  readonly changes: unknown[] = [];
}

describe('Accordion, value and the items stay in step', () => {
  it.each([
    { mode: 'multi', multi: true, value: ['b', 'a'], open: ['a', 'b'] },
    { mode: 'single', multi: false, value: ['b'], open: ['b'] },
  ])('keeps the start value of [(value)] and tells the items, $mode', async ({ multi, value, open }) => {
    const { page } = await show(value, multi);
    expect(openNames()).toEqual(open);
    expect(page.value()).toBe(value);
    expect([page.a(), page.b()]).toEqual([open.includes('a'), open.includes('b')]);
    expect(page.log).toEqual([]);
  });

  it('tells the items about another value, with expandedChange only', async () => {
    const { page, settle } = await show(['a'], true);
    page.value.set(['b']);
    await settle();
    expect([page.a(), page.b()]).toEqual([false, true]);
    expect(page.log).toEqual([]);
  });

  it('reports the list when the parent changes `expanded` of an item, and keeps both in step', async () => {
    const { page, settle } = await show(['a'], true);
    page.b.set(true);
    await settle();
    expect(openNames()).toEqual(['a', 'b']);
    expect(page.value()).toEqual(['a', 'b']);
    page.a.set(false);
    await settle();
    expect(page.value()).toEqual(['b']);
    expect(page.log).toEqual(['value a,b', 'value b']);
  });

  it('single: the item that closes because the parent opened another one reports it', async () => {
    const { page, settle } = await show(['b'], false);
    page.a.set(true);
    await settle();
    expect(openNames()).toEqual(['a']);
    expect(page.b()).toBe(false);
    expect(page.log).toEqual(['value a', 'b closed']);
  });

  it('works from the newest state when the user clicks after such a change', async () => {
    const { page, settle } = await show([], true);
    page.a.set(true);
    await settle();
    trigger('b').click();
    await settle();
    expect(page.value()).toEqual(['a', 'b']);
    expect([page.a(), page.b()]).toEqual([true, true]);
  });

  it('keeps the value of an item that is not there when the user opens another one', async () => {
    const { page, settle } = await show(['c'], true);
    trigger('a').click();
    await settle();
    expect(page.value()).toEqual(['a', 'c']);
    page.late.set({ expanded: false });
    await settle();
    expect(openNames()).toEqual(['a', 'c']);
    expect(page.log).toEqual(['value a,c', 'a opened']);
  });

  it('takes a late item that starts open, without a report, and the next report names it', async () => {
    const { page, settle } = await show(['a'], true);
    page.late.set({ expanded: true });
    await settle();
    expect(openNames()).toEqual(['a', 'c']);
    expect(page.log).toEqual([]);
    trigger('b').click();
    await settle();
    expect(page.value()).toEqual(['a', 'b', 'c']);
  });

  it('opens and closes an item without a value', async () => {
    const { page, settle } = await show(['a'], true);
    trigger('d').click();
    await settle();
    expect(openNames()).toEqual(['a', 'd']);
    expect(page.value()).toHaveLength(2);
    trigger('d').click();
    await settle();
    expect(page.value()).toEqual(['a']);
  });
});

describe('Accordion with a value, on the server and hydrated', () => {
  it('renders the named items open, hydrates them without a report, and a click works', async () => {
    const html = await renderOnServer(ServerPage);
    const open = [...html.matchAll(/aria-expanded="(true|false)"/g)].map((match) => match[1]);
    expect(open).toEqual(['false', 'true', 'true', 'false', 'true']);
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    const app = await bootstrapOnClient(true, ServerPage);
    const { changes } = app.components[0]?.instance as ServerPage;
    await app.whenStable();
    expect(openNames()).toEqual(['b', 'c', 'y']);
    expect(changes).toEqual([]);
    trigger('a').click();
    await app.whenStable();
    expect(openNames()).toEqual(['a', 'b', 'c', 'y']);
    expect(changes).toEqual([['a', 'b', 'c']]);
    app.destroy();
    document.body.innerHTML = '';
  });
});
