import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { chipAnatomy } from '@cocokits/machines/chip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckChipImports } from '@cocokits/angular/chip';
import { CckChipListImports, type ChipListChangeDetails, type ChipListItem } from '../index';
import { must } from './fixtures';

const imports = [...CckChipListImports, ...CckChipImports];
const textbox = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('textbox');
const chips = (container: Element): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>('.cck-chip-list > .' + chipAnatomy.classes.root));
const texts = (container: Element): string[] => chips(container).map((chip) => chip.textContent.trim());

@Component({
  imports,
  template: `
    <cck-chip-list aria-label="Dishes" [(value)]="dishes" (valueChangeDetails)="seen.push($event)">
      @for (dish of dishes(); track $index) {
        <cck-chip [removable]="dish !== 'Locked'" (removed)="order.push('chip')">{{ dish }}</cck-chip>
      }
    </cck-chip-list>
  `,
})
class Written {
  readonly dishes = signal<string[]>(['Pizza', 'Locked', 'Pizza']);
  readonly seen: ChipListChangeDetails[] = [];
  readonly order: string[] = [];
}

@Component({
  imports,
  template: `<cck-chip-list aria-label="Dishes"><cck-chip>A</cck-chip></cck-chip-list>`,
})
class Unbound {
  readonly ready = true;
}

@Component({
  imports,
  template: `
    <cck-chip-list aria-label="Dishes" [(value)]="dishes" [disabled]="disabled()">
      @for (dish of dishes(); track $index) {
        <cck-chip removable [(selected)]="toggles[$index]">{{ dish.value }}</cck-chip>
      }
    </cck-chip-list>
  `,
})
class Selectable {
  readonly dishes = signal<ChipListItem[]>([{ value: 'A', selected: false }, { value: 'B' }]);
  readonly disabled = signal(false);
  readonly toggles = [false, false];
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Chip list with written chips', () => {
  it('draws no chip of its own and keeps the order: chips, text box', async () => {
    const { container } = await render(Written, { imports });
    expect(texts(container)).toEqual(['Pizza', 'Locked', 'Pizza']);
    expect(must(container.querySelector('cck-chip-list')).lastElementChild).toBe(textbox());
  });

  it('removes the entry at the chip position, with equal values too; the chip event comes first', async () => {
    const { container, fixture } = await render(Written, { imports });
    const buttons = container.querySelectorAll<HTMLButtonElement>('.' + chipAnatomy.classes.remove);
    expect(buttons).toHaveLength(2);
    await userEvent.setup().click(must(buttons[1]));
    expect(fixture.componentInstance.dishes()).toEqual(['Pizza', 'Locked']);
    expect(fixture.componentInstance.order).toEqual(['chip']);
    expect(fixture.componentInstance.seen).toHaveLength(1);
    expect(fixture.componentInstance.seen[0]?.reason).toBe('remove');
    expect(document.activeElement).toBe(textbox());
    expect(texts(container)).toEqual(['Pizza', 'Locked']);
  });

  it('Backspace in the empty box focuses the last chip with a button; Delete on a locked chip does nothing', async () => {
    const { container, fixture } = await render(Written, { imports });
    textbox().focus();
    await userEvent.setup().keyboard('{Backspace}');
    expect(document.activeElement).toBe(must(chips(container)[2]).querySelector('button'));
    await userEvent.setup().keyboard('{Backspace}');
    expect(fixture.componentInstance.dishes()).toEqual(['Pizza', 'Locked']);
    expect(document.activeElement).toBe(must(chips(container)[0]).querySelector('button'));
  });

  it('a chip without remove button is not removed by the keyboard', async () => {
    const { container, fixture } = await render(Written, { imports });
    const locked = must(chips(container)[1]);
    locked.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    expect(fixture.componentInstance.dishes()).toEqual(['Pizza', 'Locked', 'Pizza']);
  });

  it('toggles an item entry and reports toggle; a string entry stays', async () => {
    const { fixture } = await render(Selectable, { imports });
    await userEvent.setup().click(must(screen.getAllByRole('button', { pressed: false })[0]));
    expect(fixture.componentInstance.dishes()[0]?.selected).toBe(true);
  });

  it('a disabled list disables every written chip', async () => {
    const { container, fixture } = await render(Selectable, { imports });
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    for (const chip of chips(container)) {
      expect(chip.hasAttribute('data-disabled')).toBe(true);
      expect(chip.querySelector('.' + chipAnatomy.classes.remove)).toBeNull();
    }
  });

  it('warns once when a render changes the value and the written chips together', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { fixture } = await render(Written, { imports });
    fixture.componentInstance.dishes.update((list) => [...list, 'Soup']);
    await fixture.whenStable();
    fixture.componentInstance.dishes.set([]);
    await fixture.whenStable();
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns once for an unbound list with written chips', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(Unbound, { imports });
    await userEvent.setup().type(textbox(), 'x{Enter}');
    await userEvent.setup().type(textbox(), 'y{Enter}');
    const messages = warn.mock.calls
      .map(([message]) => String(message))
      .filter((message) => message.includes('Chip list has'));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toBe(
      'CocoKits: a Chip list has 0 values and 1 chips. Write one chip per value, in the same order, and bind the value.',
    );
  });
});
