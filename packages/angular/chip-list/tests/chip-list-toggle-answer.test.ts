import { ApplicationRef, Component, inject, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckChipImports } from '@cocokits/angular/chip';
import { CckChipListImports, type ChipListItem } from '../index';

type Entries = readonly ChipListItem[];

/** The chips that the list draws, or one written chip that binds its entry. */
@Component({
  imports: [...CckChipListImports, ...CckChipImports],
  template: `
    <cck-chip-list aria-label="Dishes" [value]="entries()" (valueChange)="onValue($event)">
      @if (written()) {
        @for (entry of entries(); track $index) {
          <cck-chip [selected]="entry.selected" (selectedChange)="presses.push($event)">{{ entry.value }}</cck-chip>
        }
      }
    </cck-chip-list>
  `,
})
class Host {
  readonly entries = signal<Entries>([{ value: 'Pizza', selected: false }]);
  readonly written = signal(false);
  readonly reports: (boolean | undefined)[] = [];
  readonly presses: (boolean | undefined)[] = [];
  answer: (next: Entries) => Entries | undefined = () => undefined;

  onValue(next: Entries): void {
    this.reports.push(next[0]?.selected);
    const entries = this.answer(next);
    if (entries) this.entries.set(entries);
  }
}

const answers = [
  {
    parent: 'with its old entries in a new array',
    answer: () => [{ value: 'Pizza', selected: false }],
    shown: [false, false, false],
    reports: [true, true, true],
    presses: [true, true, true],
  },
  {
    parent: 'with nothing',
    answer: () => undefined,
    shown: [true, false, true],
    reports: [true, false, true],
    presses: [true, false, true],
  },
  {
    parent: 'with the new entries',
    answer: (next: Entries) => next,
    shown: [true, false, true],
    reports: [true, false, true],
    presses: [true, false, true],
  },
];

describe('Chip list and the state of a chip after three presses', () => {
  it.each(
    answers.flatMap((row) => [
      { ...row, chips: 'drawn', written: false },
      { ...row, chips: 'written', written: true },
    ]),
  )('$chips chip, the parent answers $parent: the chip shows what the list has', async (row) => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.written.set(row.written);
    host.answer = row.answer;
    await fixture.whenStable();
    const user = userEvent.setup();
    const pressed = (): boolean =>
      screen.getByRole('button', { name: 'Pizza' }).getAttribute('aria-pressed') === 'true';
    expect(pressed()).toBe(false);
    const shown: boolean[] = [];
    for (let press = 0; press < 3; press += 1) {
      await user.click(screen.getByRole('button', { name: 'Pizza' }));
      await fixture.whenStable();
      shown.push(pressed());
    }
    expect(shown).toEqual(row.shown);
    // Each press toggles what the list has, so a report that differs from the press would show two states.
    expect(host.reports).toEqual(row.reports);
    // One event per press. The chip that goes back to the state of the list tells nothing: no user did that.
    if (row.written) expect(host.presses).toEqual(row.presses);
  });
});

@Component({
  imports: [...CckChipListImports, ...CckChipImports],
  template: `
    <cck-chip-list aria-label="Dishes" [(value)]="entries" (valueChange)="reports.push($event[0]?.selected)">
      @for (chip of chips(); track chip.name) {
        <cck-chip [selected]="chip.selected" (selectedChange)="presses.push($event)" (click)="onClick()">{{
          chip.name
        }}</cck-chip>
      }
    </cck-chip-list>
  `,
})
class WrittenHost {
  private readonly app = inject(ApplicationRef);
  readonly entries = signal<Entries>([{ value: 'Pizza', selected: false }]);
  readonly chips = signal([{ name: 'Pizza', selected: true }]);
  readonly reports: (boolean | undefined)[] = [];
  readonly presses: (boolean | undefined)[] = [];
  rendersOnClick = false;

  onClick(): void {
    if (this.rendersOnClick) this.app.tick();
  }
}

describe('a written chip whose state differs from its entry', () => {
  const pressed = (name: string): string | null => screen.getByRole('button', { name }).getAttribute('aria-pressed');

  it('shows the entry in the first render and emits nothing', async () => {
    const { fixture } = await render(WrittenHost);
    await fixture.whenStable();
    expect(pressed('Pizza')).toBe('false');
    expect(fixture.componentInstance.presses).toEqual([]);
    expect(fixture.componentInstance.reports).toEqual([]);
  });

  it('emits once per press when a render runs between the click of the chip and the click of the list', async () => {
    const { fixture } = await render(WrittenHost);
    const host = fixture.componentInstance;
    await fixture.whenStable();
    host.presses.length = 0;
    host.rendersOnClick = true;
    const user = userEvent.setup();
    for (const expected of ['true', 'false', 'true']) {
      await user.click(screen.getByRole('button', { name: 'Pizza' }));
      await fixture.whenStable();
      expect(pressed('Pizza')).toBe(expected);
    }
    expect(host.presses).toEqual([true, false, true]);
    expect(host.reports).toEqual([true, false, true]);
  });

  it('reads its new entry when a chip before it goes later than the entry', async () => {
    const { fixture } = await render(WrittenHost);
    const host = fixture.componentInstance;
    const names = [
      { name: 'Pizza', selected: true },
      { name: 'Pasta', selected: false },
      { name: 'Soup', selected: true },
    ];
    host.chips.set(names);
    host.entries.set(names.map(({ name, selected }) => ({ value: name, selected })));
    await fixture.whenStable();
    host.entries.update((entries) => entries.slice(1));
    await fixture.whenStable();
    host.chips.set(names.slice(1));
    await fixture.whenStable();
    expect([pressed('Pasta'), pressed('Soup')]).toEqual(['false', 'true']);
  });
});
