import { Component, signal, type Type } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { chipAnatomy } from '@cocokits/machines/chip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckChipImports } from '@cocokits/angular/chip';
import { CckChipListImports, type ChipListChangeDetails, type ChipListItem } from '../index';
import { must } from './fixtures';

const imports = [...CckChipListImports, ...CckChipImports];
const textbox = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('textbox');
const chips = (): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>('.cck-chip-list > .' + chipAnatomy.classes.root));
const texts = (): string[] => chips().map((chip) => chip.textContent.trim());
const removeOf = (text: string): HTMLElement => screen.getByRole('button', { name: `Remove ${text}` });
const removeButtons = (): Element[] => Array.from(document.querySelectorAll('.' + chipAnatomy.classes.remove));

type Entry = string | ChipListItem;

/** One list, with written chips that bind the fields of their entry, or with the chips the list draws. */
@Component({
  imports,
  template: `
    <fieldset [disabled]="fieldset()">
      <cck-chip-list
        aria-label="Dishes"
        [(value)]="dishes"
        [disabled]="disabled()"
        [readonly]="readOnly()"
        (valueChangeDetails)="onChange($event)"
      >
        @if (written()) {
          @for (entry of dishes(); track $index) {
            <cck-chip
              [removable]="allRemovable() || item(entry).removable !== false"
              [selected]="item(entry).selected"
              (removed)="order.push('remove:' + item(entry).value)"
              >{{ item(entry).value }}</cck-chip
            >
          }
        }
      </cck-chip-list>
    </fieldset>
  `,
})
class Host {
  readonly dishes = signal<readonly Entry[]>([]);
  readonly written = signal(true);
  readonly disabled = signal(false);
  readonly readOnly = signal(false);
  readonly fieldset = signal(false);
  /** Every chip shows a remove button, whatever its entry says. */
  readonly allRemovable = signal(false);
  readonly seen: ChipListChangeDetails<Entry>[] = [];
  readonly order: string[] = [];

  item(entry: Entry): ChipListItem {
    return typeof entry === 'string' ? { value: entry } : entry;
  }

  onChange(details: ChipListChangeDetails<Entry>): void {
    this.seen.push(details);
    this.order.push(`change:${details.reason}`);
  }
}

async function renderHost(dishes: readonly Entry[], written = true) {
  const { fixture } = await render(Host, { imports });
  const host = fixture.componentInstance;
  host.written.set(written);
  host.dishes.set(dishes);
  await fixture.whenStable();
  return { fixture, host, user: userEvent.setup() };
}

@Component({ imports, template: `<cck-chip-list aria-label="T" />` })
class Empty {
  readonly ready = true;
}

@Component({ imports, template: `<cck-chip-list aria-label="T" [value]="['A', 'B']" />` })
class Drawn {
  readonly ready = true;
}

@Component({
  imports,
  template: `<cck-chip-list aria-label="T" [value]="values">
    <cck-chip>One</cck-chip>
    <cck-chip>Two</cck-chip>
  </cck-chip-list>`,
})
class TwoWritten {
  protected readonly values = ['A', 'B'];
}

@Component({ imports, template: `<cck-chip-list aria-label="Dishes"><cck-chip>A</cck-chip></cck-chip-list>` })
class Unbound {
  readonly ready = true;
}

afterEach(() => {
  vi.restoreAllMocks();
});

function spyOnCount(): () => string[] {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  return () =>
    warn.mock.calls.map(([message]) => String(message)).filter((message) => message.includes('a Chip list has'));
}

const countWarning = (values: number, count: number): string =>
  `CocoKits: a Chip list has ${String(values)} values and ${String(count)} chips. Write one chip per value, in the same order, and bind the value.`;

describe('Chip list who draws the chips (1)', () => {
  it.each<[string, Type<unknown>, string[]]>([
    ['1: empty, none written', Empty, []],
    ['2: two values, none written', Drawn, ['A', 'B']],
    ['3: two values, two written', TwoWritten, ['One', 'Two']],
  ])('state %s', async (_name, component, expected) => {
    const warnings = spyOnCount();
    await render(component, { imports });
    expect(texts()).toEqual(expected);
    expect(warnings()).toEqual([]);
  });

  it('draws no chip of its own and keeps the order: chips, text box', async () => {
    await renderHost(['Pizza', 'Locked', 'Pizza']);
    expect(texts()).toEqual(['Pizza', 'Locked', 'Pizza']);
    expect(must(document.querySelector('cck-chip-list')).lastElementChild).toBe(textbox());
  });

  it('state 4, and "add one": the user adds a value, three written chips, no warning', async () => {
    const warnings = spyOnCount();
    const { user } = await renderHost(['A', 'B']);
    await user.type(textbox(), 'C{Enter}');
    expect(texts()).toEqual(['A', 'B', 'C']);
    expect(warnings()).toEqual([]);
  });

  it('remove one of three, value bound: two chips and no warning', async () => {
    const warnings = spyOnCount();
    const { user } = await renderHost(['A', 'B', 'C']);
    await user.click(removeOf('B'));
    expect(texts()).toEqual(['A', 'C']);
    expect(warnings()).toEqual([]);
  });

  it('state 5: the user removes all three; no chip in the same render as the value, and no warning', async () => {
    const warnings = spyOnCount();
    const { fixture, host, user } = await renderHost(['A', 'B', 'C']);
    await user.click(removeOf('A'));
    await user.click(removeOf('B'));
    removeOf('C').click();
    expect(host.dishes()).toEqual([]);
    fixture.detectChanges();
    expect(chips()).toHaveLength(0);
    await fixture.whenStable();
    expect(warnings()).toEqual([]);
  });

  it('state 6: two written chips, the value not bound back, the user adds one: one warning', async () => {
    const warnings = spyOnCount();
    await render(TwoWritten, { imports });
    await userEvent.setup().type(textbox(), 'C{Enter}');
    await userEvent.setup().type(textbox(), 'D{Enter}');
    expect(chips()).toHaveLength(2);
    expect(warnings()).toEqual([countWarning(3, 2)]);
  });

  it('warns once for an unbound list with written chips', async () => {
    const warnings = spyOnCount();
    await render(Unbound, { imports });
    await userEvent.setup().type(textbox(), 'x{Enter}');
    await userEvent.setup().type(textbox(), 'y{Enter}');
    expect(warnings()).toEqual([countWarning(0, 1)]);
  });

  it('does not warn when a render changes the value and the written chips together', async () => {
    const warnings = spyOnCount();
    const { fixture, host } = await renderHost(['A', 'B']);
    host.dishes.set(['A', 'B', 'C']);
    await fixture.whenStable();
    host.dishes.set([]);
    await fixture.whenStable();
    expect(chips()).toHaveLength(0);
    expect(warnings()).toEqual([]);
  });
});

describe('Chip list written chips: remove by button (2)', () => {
  it.each([
    ['first', 'A', ['B', 'C']],
    ['middle', 'B', ['A', 'C']],
    ['last', 'C', ['A', 'B']],
  ])('removes the %s entry; the chip event comes first, one change, focus on the box', async (_name, text, left) => {
    const { host, user } = await renderHost(['A', 'B', 'C']);
    await user.click(removeOf(text));
    expect(host.dishes()).toEqual(left);
    expect(texts()).toEqual(left);
    expect(host.order).toEqual([`remove:${text}`, 'change:remove']);
    expect(document.activeElement).toBe(textbox());
  });

  it('removes only the chip at its position when two values are equal', async () => {
    const { host, user } = await renderHost(['A', 'B', 'A']);
    await user.click(must(screen.getAllByRole('button', { name: 'Remove A' })[1]));
    expect(host.dishes()).toEqual(['A', 'B']);
    expect(host.order).toEqual(['remove:A', 'change:remove']);
    expect(document.activeElement).toBe(textbox());
  });

  it.each<[string, ChipListItem]>([
    ['removable: false', { value: 'Locked', removable: false }],
    ['disabled', { value: 'Locked', disabled: true }],
  ])('keeps an entry that is %s: the chip event, no change, focus on the box', async (_name, entry) => {
    const { fixture, host, user } = await renderHost([entry, 'B']);
    host.allRemovable.set(true);
    await fixture.whenStable();
    await user.click(removeOf('Locked'));
    expect(host.seen).toEqual([]);
    expect(host.dishes()).toEqual([entry, 'B']);
    expect(host.order).toEqual(['remove:Locked']);
    expect(document.activeElement).toBe(textbox());
  });
});

type Mode = readonly [mode: string, written: boolean];
const modes: readonly Mode[] = [
  ['written chips', true],
  ['drawn chips', false],
];

const fixed = (value: string): ChipListItem => ({ value, removable: false });

describe.each(modes)('Chip list keys read the chips as rendered, %s (3)', (_mode, written) => {
  it.each<[string, readonly Entry[], string | null]>([
    ['all removable', ['A', 'B', 'C'], 'C'],
    ['the last is not removable', ['A', 'B', fixed('C')], 'B'],
    ['none is removable', [fixed('A'), fixed('B')], null],
  ])('Backspace in the empty box focuses the last chip with a button: %s', async (_name, entries, target) => {
    const { user } = await renderHost(entries, written);
    textbox().focus();
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(target === null ? textbox() : removeOf(target));
  });

  it.each<[string, string, string[], string | null]>([
    ['Backspace', 'B', ['A', 'C'], 'A'],
    ['Backspace', 'A', ['B', 'C'], null],
    ['Delete', 'B', ['A', 'C'], 'C'],
    ['Delete', 'C', ['A', 'B'], null],
  ])('%s on chip %s removes it; the focus goes to the neighbour, else the box', async (key, text, left, target) => {
    const { host, user } = await renderHost(['A', 'B', 'C'], written);
    removeOf(text).focus();
    await user.keyboard(`{${key}}`);
    expect(host.dishes()).toEqual(left);
    expect(document.activeElement).toBe(target === null ? textbox() : removeOf(target));
  });

  it.each(['Backspace', 'Delete'])('%s on a chip without a remove button removes nothing', async (key) => {
    const entries: readonly Entry[] = [{ value: 'A', removable: false, selected: false }, 'B'];
    const { host, user } = await renderHost(entries, written);
    screen.getByRole('button', { name: 'A' }).focus();
    await user.keyboard(`{${key}}`);
    expect(host.dishes()).toEqual(entries);
  });
});

describe('Chip list written chips: toggle (4)', () => {
  it('flips selected of an item entry and reports toggle', async () => {
    const { host, user } = await renderHost([{ value: 'A', selected: false }]);
    await user.click(screen.getByRole('button', { name: 'A' }));
    expect(host.dishes()).toEqual([{ value: 'A', selected: true }]);
    expect(host.seen.map((details) => details.reason)).toEqual(['toggle']);
    expect(screen.getByRole('button', { name: 'A' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('toggles a chip whose [(selected)] is bound to its item', async () => {
    @Component({
      imports,
      template: `<cck-chip-list aria-label="T" [value]="items()" (valueChange)="order.push('list'); items.set($event)">
        @for (item of items(); track item.value) {
          <cck-chip [(selected)]="item.selected" (selectedChange)="order.push('chip:' + $event)">{{
            item.value
          }}</cck-chip>
        }
      </cck-chip-list>`,
    })
    class Bound {
      readonly items = signal<readonly { value: string; selected?: boolean | undefined }[]>([
        { value: 'A', selected: false },
        { value: 'B', selected: true },
      ]);
      readonly order: string[] = [];
    }
    const { fixture } = await render(Bound, { imports });
    const { items, order } = fixture.componentInstance;
    const user = userEvent.setup();
    const press = async (): Promise<(string | null)[]> => {
      await user.click(screen.getByRole('button', { name: 'A' }));
      await fixture.whenStable();
      return screen.getAllByRole('button').map((button) => button.getAttribute('aria-pressed'));
    };
    expect(await press()).toEqual(['true', 'true']);
    expect(items().map((item) => item.selected)).toEqual([true, true]);
    expect(await press()).toEqual(['false', 'true']);
    expect(order).toEqual(['chip:true', 'list', 'chip:false', 'list']);
  });

  it('keeps the value of a string entry when its chip is pressed', async () => {
    @Component({
      imports,
      template: `<cck-chip-list aria-label="T" [(value)]="values" (valueChangeDetails)="seen.push($event)">
        <cck-chip [selected]="false">Pizza</cck-chip>
      </cck-chip-list>`,
    })
    class Strings {
      readonly values = signal(['Pizza']);
      readonly seen: ChipListChangeDetails[] = [];
    }
    const { fixture } = await render(Strings, { imports });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Pizza' }));
    expect(fixture.componentInstance.values()).toEqual(['Pizza']);
    expect(fixture.componentInstance.seen).toEqual([]);
  });
});

describe('Chip list written chips: disabled and read-only (5)', () => {
  it.each(['disabled', 'readOnly', 'fieldset'] as const)('%s disables every written chip', async (flag) => {
    const { fixture, host } = await renderHost(['A', { value: 'B', selected: false }]);
    host[flag].set(true);
    await fixture.whenStable();
    expect(chips().map((chip) => chip.hasAttribute('data-disabled'))).toEqual([true, true]);
    expect(removeButtons()).toHaveLength(0);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'B', pressed: false }).disabled).toBe(true);
  });
});
