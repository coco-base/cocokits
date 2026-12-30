import { Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckMenuImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckMenuImports],
  template: `
    <button [cckMenuTriggerFor]="menu">{{ name }}</button>
    <ng-template #menu>
      <cck-menu-content><cck-menu-item>Rename</cck-menu-item></cck-menu-content>
    </ng-template>
  `,
})
class Host {
  readonly name = 'Actions';
}

describe('Menu keys that follow the opening click at once', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('has the focus on the first item when a key follows', async () => {
    await render(Host);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    trigger.click();
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: true, cancelable: true }));
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Rename' }));
  });

  it('renders the menu before the next event, so the next key goes to its first item', async () => {
    await render(Host);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    trigger.click();
    await Promise.resolve();
    expect(screen.queryByRole('menuitem', { name: 'Rename' })).not.toBeNull();
  });
});
