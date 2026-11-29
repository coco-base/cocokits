import { signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDialogImports } from '../dialog';
import { stubOverlayApis } from '../dialog/tests/overlay-stubs';
import { CckMenuImports } from '../menu';
import { CckPopoverImports } from '../popover';
import { CckTooltipImports } from '../tooltip';

const imports = [...CckMenuImports, ...CckPopoverImports, ...CckTooltipImports, ...CckDialogImports];

interface Overlay {
  readonly name: string;
  /** The markup of the trigger and its template; `{open}` is the bound state. */
  readonly markup: string;
}

const OVERLAYS: readonly Overlay[] = [
  {
    name: 'Menu',
    markup: `<button type="button" cckTooltip="Hint" [cckMenuTriggerFor]="o" [(open)]="open">Trigger</button>
      <ng-template #o><cck-menu-content><cck-menu-item>Edit</cck-menu-item></cck-menu-content></ng-template>`,
  },
  {
    name: 'Menu, rich tooltip first',
    markup: `<button type="button" [cckTooltipTriggerFor]="tip" [cckMenuTriggerFor]="o" [(open)]="open">Trigger</button>
      <ng-template #tip><cck-tooltip-content>Hint</cck-tooltip-content></ng-template>
      <ng-template #o><cck-menu-content><cck-menu-item>Edit</cck-menu-item></cck-menu-content></ng-template>`,
  },
  {
    name: 'Sub-menu',
    markup: `<button type="button" [cckMenuTriggerFor]="parent" [open]="true">Parent</button>
      <ng-template #parent>
        <cck-menu-content aria-label="Parent">
          <cck-menu-sub-trigger cckTooltip="Hint" [cckMenuTriggerFor]="o" [(open)]="open">Trigger</cck-menu-sub-trigger>
        </cck-menu-content>
      </ng-template>
      <ng-template #o><cck-menu-sub-content><cck-menu-item>Email</cck-menu-item></cck-menu-sub-content></ng-template>`,
  },
  {
    name: 'Popover',
    markup: `<button type="button" cckTooltip="Hint" [cckPopoverTriggerFor]="o" [(open)]="open">Trigger</button>
      <ng-template #o><cck-popover-content aria-label="Pop">Text</cck-popover-content></ng-template>`,
  },
  {
    name: 'Dialog',
    markup: `<button type="button" cckTooltip="Hint" [cckDialogTriggerFor]="o" [(open)]="open">Trigger</button>
      <ng-template #o><dialog cckDialogContent aria-label="Dlg"><button cckDialogClose type="button">Close</button></dialog></ng-template>`,
  },
];

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(OVERLAYS)('$name trigger that also has a tooltip', (overlay) => {
  it('shows the overlay data-state and id: nothing shown, tooltip shown, overlay open', async () => {
    const open = signal(false);
    const { fixture } = await render(overlay.markup, { imports, componentProperties: { open } });
    const trigger = await screen.findByText('Trigger');
    const id = trigger.id;
    expect(id).not.toBe('');
    expect(trigger.getAttribute('data-state')).toBe('closed');

    trigger.focus();
    fixture.detectChanges();
    await waitFor(() => {
      expect(document.querySelector('.cck-tooltip__content[data-state="open"]')).not.toBeNull();
    });
    expect(trigger.getAttribute('data-state')).toBe('closed');
    expect(trigger.id).toBe(id);
    expect(trigger.getAttribute('aria-describedby')).not.toBeNull();

    open.set(true);
    fixture.detectChanges();
    await waitFor(() => {
      expect(trigger.getAttribute('data-state')).toBe('open');
    });
    expect(trigger.id).toBe(id);
  });
});
