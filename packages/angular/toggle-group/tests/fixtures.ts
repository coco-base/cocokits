import { Component, signal } from '@angular/core';
import { screen } from '@testing-library/angular';
import { CckToggleImports } from '@cocokits/angular/toggle';
import { CckToggleGroupImports, type ToggleGroupChangeDetails } from '../index';

export const imports = [...CckToggleGroupImports, ...CckToggleImports];

/** Returns the value, or fails the test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
}

/** The Toggle with this text, whatever its role. */
export const item = (name: string): HTMLButtonElement => screen.getByText(name, { selector: 'button' });

const labels = ['Bold', 'Italic', 'Underline'] as const;

/** The names of the pressed Toggles, in document order, read from the ARIA state. */
export const pressedNames = (): string[] =>
  labels.filter((name) => {
    const toggle = item(name);
    return toggle.getAttribute('aria-pressed') === 'true' || toggle.getAttribute('aria-checked') === 'true';
  });

/** A group with every input bound; `Italic` can be disabled. */
@Component({
  imports,
  template: `
    <cck-toggle-group
      aria-label="Text style"
      [(value)]="value"
      [multiple]="multiple()"
      [disallowEmpty]="disallowEmpty()"
      [orientation]="orientation()"
      [loop]="loop()"
      [disabled]="disabled()"
      (valueChangeDetails)="events.push($event)"
    >
      <button cckToggle value="bold">Bold</button>
      <button cckToggle value="italic" [disabled]="italicDisabled()">Italic</button>
      <button cckToggle value="underline">Underline</button>
    </cck-toggle-group>
    <button type="button">after</button>
  `,
})
export class Host {
  readonly value = signal<string | readonly string[] | null>(null);
  readonly multiple = signal(false);
  readonly disallowEmpty = signal<boolean | undefined>(undefined);
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
  readonly loop = signal(true);
  readonly disabled = signal(false);
  readonly italicDisabled = signal(false);
  readonly events: ToggleGroupChangeDetails[] = [];
}
