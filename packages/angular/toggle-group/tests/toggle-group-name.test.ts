import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { imports } from './fixtures';

@Component({
  imports,
  template: `
    <span id="first">First</span>
    <span id="second">Second</span>
    <cck-toggle-group
      [id]="id()"
      [aria-label]="label()"
      [aria-labelledby]="labelledBy()"
      [aria-describedby]="describedBy()"
    >
      <button cckToggle value="a">A</button>
    </cck-toggle-group>
  `,
})
class Bound {
  readonly id = signal<string | undefined>('one');
  readonly label = signal<string | undefined>('Mine');
  readonly labelledBy = signal<string | undefined>(undefined);
  readonly describedBy = signal<string | undefined>('first');
}

describe('Toggle group name and description', () => {
  it('follows a bound id, aria-label, aria-labelledby and aria-describedby', async () => {
    const { fixture } = await render(Bound);
    const host = fixture.componentInstance;
    const root = screen.getByRole('radiogroup', { name: 'Mine' });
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
    expect(screen.getByRole('radiogroup', { name: 'Second' })).toBe(root);
  });
});
