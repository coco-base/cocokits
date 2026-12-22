import { Location } from '@angular/common';
import { Component, signal, type Provider, type Type, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideCckConfig } from '@cocokits/angular-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CCK_DIALOG_CONFIG, CckDialogImports, provideCckDialogConfig, type CckDialogConfig } from '../index';
import { stubOverlayApis } from './overlay-stubs';
import { boxAt, closed, pressBackdrop } from './queries';
import { must } from './service-fixtures';

const CONTENT = `<dialog cckDialogContent aria-label="Edit"><cck-dialog-body>Body</cck-dialog-body><button cckDialogClose type="button">Done</button></dialog>`;

@Component({
  imports: [...CckDialogImports],
  template: `<button type="button" [cckDialogTriggerFor]="edit" [(open)]="open">Edit</button
    ><ng-template #edit>${CONTENT}</ng-template>`,
})
class Trigger {
  readonly open = signal(false);
}

@Component({
  imports: [...CckDialogImports],
  template: `<ng-template cckDialog [(open)]="open">${CONTENT}</ng-template>`,
})
class Bare {
  readonly open = signal(false);
}

@Component({
  imports: [...CckDialogImports],
  template: `<button type="button" [cckDialogTriggerFor]="edit" [(open)]="open" [disableClose]="false">Edit</button
    ><ng-template #edit>${CONTENT}</ng-template>`,
})
class Instance {
  readonly open = signal(false);
}

@Component({
  imports: [...CckDialogImports],
  template: `<button type="button" [cckDialogTriggerFor]="edit" [(open)]="open" [closePredicate]="own">Edit</button
    ><ng-template #edit>${CONTENT}</ng-template>`,
})
class OwnPredicate {
  readonly open = signal(false);
  readonly calls: unknown[][] = [];
  readonly own = (...args: unknown[]): boolean => {
    this.calls.push(args);
    return true;
  };
}

/** A history traversal: TestBed gives the app a mock platform location, which delivers `popstate` itself. */
function popBack(): void {
  const location = TestBed.inject(Location);
  location.go('/was-here');
  location.go('/now-here');
  location.back();
}

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
});

/** Renders the page with the providers and opens its dialog. */
async function open<T extends { open: WritableSignal<boolean> }>(page: Type<T>, providers: Provider[]) {
  const user = userEvent.setup();
  const view = await render(page, { providers, routes: [{ path: '**', children: [] }] });
  if (page === Bare) view.fixture.componentInstance.open.set(true);
  else await user.click(screen.getByRole('button', { name: 'Edit' }));
  await waitFor(() => {
    expect(document.querySelector('dialog[open]')).not.toBeNull();
  });
  const dialog = must(document.querySelector<HTMLDialogElement>('dialog[open]'));
  return { user, view, dialog };
}

describe.each([
  ['cckDialogTriggerFor', Trigger],
  ['ng-template cckDialog', Bare],
] as const)('the template Dialog config on %s', (_name, page) => {
  const keepsOpen = async (providers: Provider[]): Promise<void> => {
    const { user, view, dialog } = await open(page, providers);
    await user.keyboard('{Escape}');
    boxAt(dialog);
    pressBackdrop(dialog, { clientX: 10, clientY: 10 });
    await view.fixture.whenStable();
    expect(screen.queryByRole('dialog')).not.toBeNull();
    expect(view.fixture.componentInstance.open()).toBe(true);
  };

  it('provideCckDialogConfig keeps the dialog open on Escape and a backdrop press', async () => {
    await keepsOpen([provideCckDialogConfig({ disableClose: true })]);
  });

  it('the dialog key of provideCckConfig does the same', async () => {
    await keepsOpen([provideCckConfig({ dialog: { disableClose: true } })]);
  });

  it('modal: false from a provider shows the dialog without a backdrop', async () => {
    const { dialog } = await open(page, [provideCckDialogConfig({ modal: false })]);
    expect(dialog.hasAttribute('data-modal')).toBe(false);
  });

  it('role: alertdialog, width and autoFocus come from a provider', async () => {
    const { dialog } = await open(page, [
      provideCckDialogConfig({ role: 'alertdialog', width: 480, autoFocus: 'dialog' }),
    ]);
    expect(dialog.getAttribute('role')).toBe('alertdialog');
    expect(dialog.style.width).toBe('480px');
    expect(dialog.hasAttribute('autofocus')).toBe(true);
  });

  it('restoreFocus: false leaves the focus where it is', async () => {
    const { user } = await open(page, [provideCckDialogConfig({ restoreFocus: false })]);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    await closed();
    expect(document.activeElement).not.toBe(screen.queryByRole('button', { name: 'Edit' }));
  });

  it('closeOnNavigation: false keeps the dialog open on a history change', async () => {
    const { view } = await open(page, [provideCckDialogConfig({ closeOnNavigation: false })]);
    popBack();
    await view.fixture.whenStable();
    expect(screen.queryByRole('dialog')).not.toBeNull();
  });

  it('closeOnNavigation closes it without the config', async () => {
    const { view } = await open(page, []);
    popBack();
    await view.fixture.whenStable();
    await closed();
  });

  it('a config closePredicate refuses the Close button and gets the value and null', async () => {
    const closePredicate = vi.fn<NonNullable<CckDialogConfig['closePredicate']>>(() => false);
    const { user, view } = await open(page, [provideCckDialogConfig({ closePredicate })]);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    await view.fixture.whenStable();
    expect(screen.queryByRole('dialog')).not.toBeNull();
    expect(closePredicate).toHaveBeenCalledTimes(1);
    const [result, config, instance] = closePredicate.mock.calls[0] ?? [];
    expect([result, instance]).toEqual([undefined, null]);
    expect(config).toMatchObject({ modal: true, role: 'dialog' });
  });

  it('a raw useValue token and the app-wide key give both keys', async () => {
    const { user, view, dialog } = await open(page, [
      { provide: CCK_DIALOG_CONFIG, useValue: { disableClose: true } },
      provideCckConfig({ dialog: { width: 480 } }),
    ]);
    expect(dialog.style.width).toBe('480px');
    await user.keyboard('{Escape}');
    await view.fixture.whenStable();
    expect(screen.queryByRole('dialog')).not.toBeNull();
  });
});

describe('the instance wins and unset keys fall through', () => {
  it('[disableClose]="false" closes on Escape under a provider disableClose: true', async () => {
    const { user } = await open(Instance, [provideCckDialogConfig({ disableClose: true })]);
    await user.keyboard('{Escape}');
    await closed();
  });

  it('a [closePredicate] input runs alone, with the details', async () => {
    const config = vi.fn(() => false);
    const { user, view } = await open(OwnPredicate, [provideCckDialogConfig({ closePredicate: config })]);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    await closed();
    expect(config).not.toHaveBeenCalled();
    expect(view.fixture.componentInstance.calls).toEqual([[{ reason: 'close', event: expect.any(Event) as Event }]]);
  });
});

/** The two levels that carry a config for every Dialog below them: one row of each key reads its effect on the part. */
describe.each([
  ['provideCckDialogConfig()', (config: CckDialogConfig): Provider => provideCckDialogConfig(config)],
  ['the app-wide dialog key', (config: CckDialogConfig): Provider => provideCckConfig({ dialog: config })],
] as const)('every Dialog config key at %s', (_level, at) => {
  it('modal: false shows the dialog without a backdrop', async () => {
    const { dialog } = await open(Trigger, [at({ modal: false })]);
    expect(dialog.hasAttribute('data-modal')).toBe(false);
  });

  it('role: alertdialog sets the role of the dialog', async () => {
    const { dialog } = await open(Trigger, [at({ role: 'alertdialog' })]);
    expect(dialog.getAttribute('role')).toBe('alertdialog');
  });

  it('closePredicate refuses the Close button', async () => {
    const closePredicate = vi.fn<NonNullable<CckDialogConfig['closePredicate']>>(() => false);
    const { user, view } = await open(Trigger, [at({ closePredicate })]);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    await view.fixture.whenStable();
    expect(screen.queryByRole('dialog')).not.toBeNull();
    expect(closePredicate).toHaveBeenCalledTimes(1);
  });

  it('closeOnNavigation: false keeps the dialog open on a history change', async () => {
    const { view } = await open(Trigger, [at({ closeOnNavigation: false })]);
    popBack();
    await view.fixture.whenStable();
    expect(screen.queryByRole('dialog')).not.toBeNull();
  });

  it('restoreFocus: false leaves the focus where it is', async () => {
    const { user } = await open(Trigger, [at({ restoreFocus: false })]);
    await user.click(screen.getByRole('button', { name: 'Done' }));
    await closed();
    expect(document.activeElement).not.toBe(screen.queryByRole('button', { name: 'Edit' }));
  });

  it.each([
    ['height', 'height', 320, '320px'],
    ['minWidth', 'minWidth', 200, '200px'],
    ['minHeight', 'minHeight', 150, '150px'],
    ['maxWidth', 'maxWidth', '90vw', '90vw'],
    ['maxHeight', 'maxHeight', '80vh', '80vh'],
  ] as const)('%s sets the inline size', async (_key, key, value, css) => {
    const { dialog } = await open(Trigger, [at({ [key]: value })]);
    expect(dialog.style[key]).toBe(css);
  });
});
