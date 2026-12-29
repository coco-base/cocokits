import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckChipListImports, type ChipListEntry } from '../index';

@Component({
  imports: [...CckChipListImports],
  template: `<cck-chip-list aria-label="Dishes" [(value)]="value" />`,
})
class Host {
  readonly value = signal<readonly ChipListEntry[]>(['Pizza', 'Steak']);
}

const press = (key: string): boolean =>
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );
const focusedChip = (): string | undefined => document.activeElement?.closest('cck-chip')?.textContent.trim();

describe('Chip list keys that follow each other at once', () => {
  it('moves to the chip that Enter just added', async () => {
    await render(Host);
    const box = screen.getByRole<HTMLInputElement>('textbox');
    box.focus();
    box.value = 'Salad';
    box.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'd', inputType: 'insertText' }));
    press('Enter');
    press('Backspace');
    expect(focusedChip()).toBe('Salad');
  });

  it('removes one chip for each Backspace', async () => {
    const { fixture } = await render(Host);
    screen.getByRole('textbox').focus();
    press('Backspace');
    press('Backspace');
    expect(focusedChip()).toBe('Pizza');
    press('Backspace');
    expect(fixture.componentInstance.value()).toEqual([]);
    expect(document.activeElement).toBe(screen.getByRole('textbox'));
  });
});
