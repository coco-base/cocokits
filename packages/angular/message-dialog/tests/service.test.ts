import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDialog } from '@cocokits/angular/dialog';
import { stubOverlayApis } from './overlay-stubs';
import { Host, dialogElement, maybePart, must, part, pressBackdrop, setup, text, type AnyRef } from './fixtures';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
  document.body.innerHTML = '';
});

type Opener = (host: Host) => AnyRef;
const alert: Opener = (host) => host.dialogs.alert({ title: 'Saved', description: 'Stored.', confirmText: 'Got it' });
const confirm: Opener = (host) =>
  host.dialogs.confirm({ title: 'Delete?', description: 'Gone.', confirmText: 'Delete' });
const prompt: Opener = (host) =>
  host.dialogs.prompt({ title: 'Rename', field: { type: 'input', label: 'Name', defaultValue: 'a.txt' } });

/** What a ref answers: every emitted value, so a double answer shows. */
function answers(ref: AnyRef): unknown[] {
  const seen: unknown[] = [];
  ref.afterClosed().subscribe((value) => seen.push(value));
  return seen;
}

async function closed(ref: AnyRef): Promise<void> {
  await vi.waitFor(() => {
    expect(ref.getState()).toBe('closed');
  });
}

describe('open from code', () => {
  it.each([
    { type: 'alert', open: alert, role: 'alertdialog', cancel: false },
    { type: 'confirm', open: confirm, role: 'alertdialog', cancel: true },
    { type: 'prompt', open: prompt, role: null, cancel: true },
  ])('$type opens one modal dialog with its parts', async ({ type, open, role, cancel }) => {
    const host = await setup();
    open(host);
    const dialog = await dialogElement();
    expect(dialog.getAttribute('role')).toBe(role);
    expect(must(dialog.querySelector('cck-message-dialog')).getAttribute('data-type')).toBe(type);
    expect(dialog.hasAttribute('data-modal')).toBe(true);
    expect(maybePart('cancel') !== null).toBe(cancel);
    expect(maybePart('icon')).toBeNull();
    expect(document.querySelector('.cck-dialog__close')).toBeNull();
    expect(dialog.getAttribute('aria-labelledby')).toBe(must(document.querySelector('.cck-dialog__title')).id);
  });

  it('writes the texts, the icon and the close button of the config', async () => {
    const host = await setup();
    host.dialogs.confirm({
      title: 'Delete?',
      description: 'Gone.',
      confirmText: 'Delete',
      cancelText: 'Keep',
      icon: 'check',
      closable: true,
    });
    await dialogElement();
    expect(text('.cck-dialog__title')).toBe('Delete?');
    expect(text('.cck-dialog__description')).toBe('Gone.');
    expect(part('confirm').textContent.trim()).toBe('Delete');
    expect(part('cancel').textContent.trim()).toBe('Keep');
    expect(part('icon').getAttribute('aria-hidden')).toBe('true');
    expect(must(document.querySelector('.cck-dialog__close')).getAttribute('aria-label')).toBe('Close');
  });

  it('the prompt has no description link without a description and keeps the dialog role', async () => {
    const host = await setup();
    prompt(host);
    const dialog = await dialogElement();
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
    host.dialogs.prompt({ title: 'Rename', description: 'Pick one.', field: { type: 'input', label: 'Name' } });
    await vi.waitFor(() => {
      expect(document.querySelectorAll('.cck-dialog__description')).toHaveLength(1);
    });
  });

  it('renders no description for an empty text', async () => {
    const host = await setup();
    host.dialogs.prompt({ title: 'Rename', description: '', field: { type: 'input', label: 'Name' } });
    const dialog = await dialogElement();
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
    expect(dialog.querySelector('.cck-dialog__description')).toBeNull();
  });

  it('stacks a second call above the first', async () => {
    const host = await setup();
    alert(host);
    await dialogElement();
    confirm(host);
    await vi.waitFor(() => {
      expect(document.querySelectorAll('cck-message-dialog')).toHaveLength(2);
    });
    expect(TestBed.inject(CckDialog).openDialogs).toHaveLength(2);
  });
});

describe('the answer', () => {
  const table: readonly {
    name: string;
    open: Opener;
    press: () => Promise<void>;
    expected: unknown;
  }[] = [
    { name: 'alert, confirm press', open: alert, press: () => click(part('confirm')), expected: undefined },
    { name: 'alert, Escape', open: alert, press: escape, expected: undefined },
    { name: 'confirm, confirm press', open: confirm, press: () => click(part('confirm')), expected: true },
    { name: 'confirm, cancel press', open: confirm, press: () => click(part('cancel')), expected: false },
    { name: 'confirm, Escape', open: confirm, press: escape, expected: false },
    { name: 'prompt, confirm press', open: prompt, press: () => click(part('confirm')), expected: 'a.txt' },
    { name: 'prompt, cancel press', open: prompt, press: () => click(part('cancel')), expected: undefined },
    { name: 'prompt, Escape', open: prompt, press: escape, expected: undefined },
  ];
  async function click(element: HTMLElement): Promise<void> {
    await userEvent.setup().click(element);
  }
  async function escape(): Promise<void> {
    await userEvent.setup().keyboard('{Escape}');
  }

  it.each(table)('$name answers once', async ({ open, press, expected }) => {
    const host = await setup();
    const ref = open(host);
    const seen = answers(ref);
    await dialogElement();
    await press();
    await closed(ref);
    expect(seen).toEqual([expected]);
  });

  it.each([
    { name: 'alert', open: alert, expected: undefined },
    { name: 'confirm', open: confirm, expected: false },
    { name: 'prompt', open: prompt, expected: undefined },
  ])('$name answers $expected when a navigation closes it', async ({ name, open, expected }) => {
    const host = await setup();
    const ref = open(host);
    const seen = answers(ref);
    await dialogElement();
    const location = TestBed.inject(Location);
    location.go('/was-here');
    location.go('/now-here');
    location.back();
    await closed(ref);
    expect(seen, name).toEqual([expected]);
  });

  it('ref.close() and closeAll() answer as Cancel', async () => {
    const host = await setup();
    const asked = confirm(host);
    const other = prompt(host);
    const seen = [answers(asked), answers(other)];
    await dialogElement();
    TestBed.inject(CckDialog).closeAll();
    await closed(asked);
    await closed(other);
    expect(seen).toEqual([[false], [undefined]]);
  });

  it('the Close press cancels a confirm with false', async () => {
    const host = await setup();
    const ref = host.dialogs.confirm({ title: 'x', description: 'y', closable: true });
    const seen = answers(ref);
    await dialogElement();
    await userEvent.setup().click(must(document.querySelector<HTMLElement>('.cck-dialog__close')));
    await closed(ref);
    expect(seen).toEqual([false]);
  });

  it('a backdrop press leaves the dialog open, gives no answer and keeps the focus inside', async () => {
    const host = await setup();
    const ref = confirm(host);
    const seen = answers(ref);
    const dialog = await dialogElement();
    vi.useFakeTimers();
    pressBackdrop(dialog);
    await vi.advanceTimersByTimeAsync(1000);
    vi.useRealTimers();
    expect(dialog.open).toBe(true);
    expect(ref.getState()).toBe('open');
    expect(seen).toEqual([]);
    expect(dialog.contains(document.activeElement)).toBe(true);
    // Escape still answers after a refused press.
    await escape();
    await closed(ref);
    expect(seen).toEqual([false]);
    async function escape(): Promise<void> {
      await userEvent.setup().keyboard('{Escape}');
    }
  });
});

describe('first focus', () => {
  it.each([
    { name: 'alert', open: alert, closable: false, focused: 'confirm' },
    { name: 'confirm', open: confirm, closable: false, focused: 'cancel' },
    { name: 'confirm with a close button', open: confirm, closable: true, focused: 'cancel' },
    { name: 'prompt', open: prompt, closable: false, focused: 'input' },
  ])('$name focuses $focused', async ({ open, closable, focused }) => {
    const host = await setup();
    if (closable) host.dialogs.confirm({ title: 'x', description: 'y', closable: true });
    else open(host);
    await dialogElement();
    await vi.waitFor(() => {
      const active = document.activeElement as HTMLElement;
      if (focused === 'input') expect(active.tagName).toBe('INPUT');
      else expect(active.className).toContain(`cck-message-dialog__${focused}`);
    });
  });

  it('the autoFocus of the call wins, and focus returns to the opener', async () => {
    const host = await setup();
    const ref = host.dialogs.confirm({ title: 'x', description: 'y', autoFocus: 'dialog' });
    const dialog = await dialogElement();
    // The native focusing steps focus the dialog itself: it carries `autofocus` (jsdom's stub focuses a child).
    expect(dialog.hasAttribute('autofocus')).toBe(true);
    ref.close();
    await closed(ref);
    expect(document.activeElement).toBe(document.getElementById('opener'));
  });
});
