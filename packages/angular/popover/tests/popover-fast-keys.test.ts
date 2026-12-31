import { Component, computed, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckPopoverImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckPopoverImports],
  template: `
    <button [cckPopoverTriggerFor]="popover" [disableClose]="unsaved()">Write a note</button>
    <ng-template #popover>
      <cck-popover-content aria-label="Note">
        <button (click)="draft.set('')">Save</button>
      </cck-popover-content>
    </ng-template>
  `,
})
class Host {
  readonly draft = signal('Buy milk');
  readonly unsaved = computed(() => this.draft() !== '');
}

const press = (key: string): boolean =>
  (document.activeElement ?? document.body).dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );

describe('Popover keys that follow another action at once', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('closes on Escape right after a click that allows the close', async () => {
    await render(Host);
    screen.getByRole('button', { name: 'Write a note' }).click();
    const save = await screen.findByRole('button', { name: 'Save' });
    await waitFor(() => {
      expect(document.activeElement).toBe(save);
    });
    press('Escape');
    expect(screen.getByRole('dialog').getAttribute('data-state')).toBe('open');
    save.click();
    press('Escape');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('renders the content before the next event, so the next key goes to it', async () => {
    await render(Host);
    screen.getByRole('button', { name: 'Write a note' }).click();
    await Promise.resolve();
    expect(screen.queryByRole('dialog')).not.toBeNull();
  });

  it('has the focus in the content when a key follows the opening click', async () => {
    await render(Host);
    const trigger = screen.getByRole('button', { name: 'Write a note' });
    trigger.focus();
    trigger.click();
    press('Enter');
    expect(document.activeElement?.textContent).toBe('Save');
  });
});
