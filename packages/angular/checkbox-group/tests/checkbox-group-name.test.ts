import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { describe, expect, it } from 'vitest';
import { CckCheckboxGroupImports } from '../index';

const imports = [...CckCheckboxGroupImports, ...CckCheckboxImports];

@Component({
  imports,
  template: `
    <span id="first">First</span>
    <span id="second">Second</span>
    <cck-checkbox-group
      [id]="id()"
      [aria-label]="label()"
      [aria-labelledby]="labelledBy()"
      [aria-describedby]="describedBy()"
    >
      <cck-checkbox submitValue="a">A</cck-checkbox>
    </cck-checkbox-group>
  `,
})
class Bound {
  readonly id = signal<string | undefined>('one');
  readonly label = signal<string | undefined>('Mine');
  readonly labelledBy = signal<string | undefined>(undefined);
  readonly describedBy = signal<string | undefined>('first');
}

describe('Checkbox group name and description', () => {
  it('follows a bound id, aria-label, aria-labelledby and aria-describedby', async () => {
    const { fixture } = await render(Bound);
    const host = fixture.componentInstance;
    const root = screen.getByRole('group', { name: 'Mine' });
    expect(root.id).toBe('one');
    expect(root.getAttribute('aria-describedby')).toBe('first');
    host.id.set('two');
    host.label.set('Yours');
    host.describedBy.set('second');
    fixture.detectChanges();
    expect(root.id).toBe('two');
    expect(root.getAttribute('aria-label')).toBe('Yours');
    expect(root.getAttribute('aria-describedby')).toBe('second');
    host.label.set(undefined);
    host.labelledBy.set('second');
    fixture.detectChanges();
    expect(root.hasAttribute('aria-label')).toBe(false);
    expect(screen.getByRole('group', { name: 'Second' })).toBe(root);
  });
});
