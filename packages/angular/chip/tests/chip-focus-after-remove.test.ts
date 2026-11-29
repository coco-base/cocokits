import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckChipImports } from '../index';

interface Entry {
  readonly name: string;
  readonly disabled?: boolean;
  readonly selected?: boolean;
}

@Component({
  imports: [...CckChipImports],
  template: `
    @if (before()) {
      <button type="button">Before</button>
    }
    <div>
      @for (chip of chips(); track chip.name) {
        <cck-chip
          removable
          [disabled]="chip.disabled ?? false"
          [selected]="chip.selected"
          (removed)="onRemoved(chip.name)"
        >
          {{ chip.name }}
        </cck-chip>
      }
    </div>
    @if (after()) {
      <button type="button">After</button>
    }
  `,
})
class Host {
  readonly chips = signal<readonly Entry[]>([]);
  readonly before = signal(false);
  readonly after = signal(false);
  keep = false;

  remove(name: string): void {
    this.chips.update((list) => list.filter((chip) => chip.name !== name));
  }

  protected onRemoved(name: string): void {
    if (!this.keep) this.remove(name);
  }
}

const chip = (name: string, extra: Partial<Entry> = {}): Entry => ({ name, ...extra });

interface Row {
  readonly start: string;
  readonly chips: readonly Entry[];
  readonly before?: boolean;
  readonly after?: boolean;
  readonly focus: { readonly name: string; readonly toggle?: boolean };
  readonly target: string;
}

const ROWS: readonly Row[] = [
  {
    start: 'remove of chip 1 of 3',
    chips: [chip('A'), chip('B'), chip('C')],
    focus: { name: 'A' },
    target: 'Remove B',
  },
  {
    start: 'remove of chip 2 of 3',
    chips: [chip('A'), chip('B'), chip('C')],
    focus: { name: 'B' },
    target: 'Remove C',
  },
  {
    start: 'remove of chip 3 of 3',
    chips: [chip('A'), chip('B'), chip('C')],
    focus: { name: 'C' },
    target: 'Remove B',
  },
  {
    start: 'remove of chip 1, chip 2 disabled',
    chips: [chip('A'), chip('B', { disabled: true }), chip('C')],
    focus: { name: 'A' },
    target: 'Remove C',
  },
  {
    start: 'remove of chip 2, chips 1 and 3 disabled, a button before',
    chips: [chip('A', { disabled: true }), chip('B'), chip('C', { disabled: true })],
    before: true,
    focus: { name: 'B' },
    target: 'Before',
  },
  {
    start: 'remove of the only chip, a button after',
    chips: [chip('A')],
    after: true,
    focus: { name: 'A' },
    target: 'After',
  },
  {
    start: 'toggle of a selectable chip',
    chips: [chip('A', { selected: false }), chip('B', { selected: false })],
    focus: { name: 'A', toggle: true },
    target: 'B',
  },
];

describe('Chip focus after it leaves', () => {
  it.each(ROWS)('$start: focus goes to $target', async (row) => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.chips.set(row.chips);
    host.before.set(row.before ?? false);
    host.after.set(row.after ?? false);
    fixture.detectChanges();
    if (row.focus.toggle) {
      screen.getByRole('button', { name: row.focus.name }).focus();
      host.remove(row.focus.name);
    } else {
      screen.getByRole('button', { name: `Remove ${row.focus.name}` }).focus();
      await user.keyboard('{Enter}');
    }
    fixture.detectChanges();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: row.target }));
  });

  it('keeps the focus on the remove button when the author keeps the chip', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.keep = true;
    host.chips.set([chip('A'), chip('B')]);
    fixture.detectChanges();
    const remove = screen.getByRole('button', { name: 'Remove A' });
    remove.focus();
    await user.keyboard('{Enter}');
    expect(document.activeElement).toBe(remove);
  });

  it('still moves the focus when the browser fires focusout with no target as the chip leaves', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.chips.set([chip('A'), chip('B')]);
    fixture.detectChanges();
    const remove = screen.getByRole('button', { name: 'Remove A' });
    remove.focus();
    remove.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    host.remove('A');
    fixture.detectChanges();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Remove B' }));
  });

  it('leaves the focus alone after it went to nothing while the chip stayed', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.chips.set([chip('A'), chip('B')]);
    fixture.detectChanges();
    const remove = screen.getByRole('button', { name: 'Remove A' });
    remove.focus();
    remove.blur();
    await Promise.resolve();
    host.remove('A');
    fixture.detectChanges();
    expect(document.activeElement).toBe(document.body);
  });

  it('leaves the focus alone when it is on another element', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.chips.set([chip('A'), chip('B')]);
    host.before.set(true);
    fixture.detectChanges();
    screen.getByRole('button', { name: 'Remove A' }).focus();
    screen.getByRole('button', { name: 'Before' }).focus();
    host.remove('A');
    fixture.detectChanges();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Before' }));
  });

  // Spec B7: "Another element; the author's code removes a chip | Focus unchanged".
  it('leaves the focus on another element when the remove button is clicked without focus', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.chips.set([chip('A'), chip('B')]);
    host.before.set(true);
    fixture.detectChanges();
    const outside = screen.getByRole('button', { name: 'Before' });
    outside.focus();
    screen.getByRole('button', { name: 'Remove A' }).dispatchEvent(new MouseEvent('click'));
    fixture.detectChanges();
    expect(document.activeElement).toBe(outside);
  });
});
