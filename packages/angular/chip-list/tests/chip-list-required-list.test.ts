import { Component, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckChipListImports } from '../index';

let sent = 0;

@Component({
  imports: [FormField, FormRoot, ...CckChipListImports],
  template: `
    <form [formRoot]="f">
      <cck-chip-list [formField]="f.dishes" aria-label="Dishes" />
      <button type="submit">send</button>
      <button type="button" (click)="write(['Pizza'])">write</button>
      <button type="button" (click)="write([])">wipe</button>
    </form>
  `,
})
class Host {
  readonly state = signal<{ dishes: string[] }>({ dishes: [] });
  readonly f = form(
    this.state,
    (path) => {
      required(path.dishes);
    },
    {
      submission: {
        action: () => {
          sent += 1;
          return Promise.resolve(undefined);
        },
      },
    },
  );

  write(dishes: string[]): void {
    this.state.set({ dishes });
  }
}

@Component({
  imports: [FormField, ...CckChipListImports],
  template: `<cck-chip-list [formField]="f.dishes" aria-label="Dishes" />`,
})
class Plain {
  readonly f = form(signal<{ dishes: string[] }>({ dishes: [] }));
}

describe('Chip list required report', () => {
  it('reports one required error while required and empty, and blocks the submit', async () => {
    sent = 0;
    const { fixture } = await render(Host);
    const dishes = fixture.componentInstance.f.dishes;
    const read = (): [boolean, string[]] => {
      fixture.detectChanges();
      return [
        dishes().invalid(),
        dishes()
          .errors()
          .map((error) => error.kind),
      ];
    };
    expect(read()).toEqual([true, ['required']]);
    await userEvent.click(screen.getByRole('button', { name: 'send' }));
    expect(sent).toBe(0);
    await userEvent.click(screen.getByRole('button', { name: 'write' }));
    expect(read()).toEqual([false, []]);
    await userEvent.click(screen.getByRole('button', { name: 'send' }));
    expect(sent).toBe(1);
    await userEvent.click(screen.getByRole('button', { name: 'wipe' }));
    expect(read()).toEqual([true, ['required']]);
  });

  it('reports nothing while the field is not required', async () => {
    const { fixture } = await render(Plain);
    expect(fixture.componentInstance.f.dishes().invalid()).toBe(false);
  });
});
