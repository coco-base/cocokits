// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageDialogProvider, useMessageDialog } from '../index';
import { api, boxAt, call, must, openDialog, part, pressOn, rootPart, stubTopLayer, track, Provider } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

const closedAgain = (): Promise<void> =>
  waitFor(() => {
    expect(openDialog()).toBeNull();
  });

describe('A dialog opened from code', () => {
  it('opens an Alert with its title, description, one confirm button and role alertdialog', async () => {
    render(<Provider />);
    const answer = track(call((dialogs) => dialogs.alert({ title: 'Saved', description: 'Your changes are stored.' })));
    const dialog = await screen.findByRole<HTMLDialogElement>('alertdialog', { name: 'Saved' });
    expect(dialog.open).toBe(true);
    expect(rootPart()?.getAttribute('data-type')).toBe('alert');
    expect(dialog.getAttribute('aria-describedby')).toBe(screen.getByText('Your changes are stored.').id);
    expect(part('confirm')?.textContent).toBe('OK');
    expect(part('confirm')?.getAttribute('type')).toBe('button');
    expect(part('cancel')).toBeNull();
    expect(part('icon')).toBeNull();
    expect(dialog.querySelector('.cck-dialog__close')).toBeNull();
    expect(answer.settled()).toBe(false);
  });

  it('opens a Confirm with the texts, the icon and the close button the call asks for', async () => {
    render(<Provider />);
    void call((dialogs) =>
      dialogs.confirm({
        title: 'Delete project?',
        description: 'This cannot be undone.',
        confirmText: 'Delete',
        cancelText: 'Keep',
        icon: 'close',
        closable: true,
      }),
    );
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete project?' });
    expect(rootPart()?.getAttribute('data-type')).toBe('confirm');
    expect(part('confirm')?.textContent).toBe('Delete');
    expect(part('cancel')?.textContent).toBe('Keep');
    expect(part('icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(dialog.querySelector('.cck-dialog__header')?.firstElementChild).toBe(part('icon'));
    expect(screen.getByRole('button', { name: 'Close' }).classList.contains('cck-dialog__close')).toBe(true);
  });

  it('opens a Prompt as a dialog with a field form, and its description is optional', async () => {
    render(<Provider />);
    void call((dialogs) => dialogs.prompt({ title: 'Rename', field: { type: 'input', label: 'Name' } }));
    const dialog = await screen.findByRole('dialog', { name: 'Rename' });
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
    expect(rootPart()?.getAttribute('data-type')).toBe('prompt');
    expect(part('field')?.localName).toBe('form');
    expect(part('field')?.hasAttribute('novalidate')).toBe(true);
    expect(part('confirm')?.getAttribute('type')).toBe('submit');
    expect(part('confirm')?.getAttribute('form')).toBe(part('field')?.id);
    await userEvent.click(must('cancel'));
    await closedAgain();

    void call((dialogs) =>
      dialogs.prompt({ title: 'Rename', description: 'Pick a name.', field: { type: 'input', label: 'Name' } }),
    );
    const described = await screen.findByRole('dialog', { name: 'Rename' });
    expect(described.getAttribute('aria-describedby')).toBe(screen.getByText('Pick a name.').id);
  });

  it('keeps the object the hook returns', () => {
    const seen: unknown[] = [];
    function Probe(): null {
      seen.push(useMessageDialog());
      return null;
    }
    const { rerender } = render(
      <MessageDialogProvider>
        <Probe />
      </MessageDialogProvider>,
    );
    rerender(
      <MessageDialogProvider>
        <Probe />
      </MessageDialogProvider>,
    );
    expect(new Set(seen).size).toBe(1);
  });

  it('throws a named error for the hook outside a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    function Probe(): null {
      useMessageDialog();
      return null;
    }
    expect(() => render(<Probe />)).toThrow('CocoKits: useMessageDialog needs a MessageDialogProvider above it.');
  });
});

type Way = 'confirm' | 'cancel' | 'close' | 'escape' | 'unmount';
type Kind = 'alert' | 'confirm' | 'prompt';

const open = (kind: Kind): Promise<unknown> =>
  call((dialogs) => {
    if (kind === 'alert') return dialogs.alert({ title: 'T', description: 'D', closable: true });
    if (kind === 'confirm') return dialogs.confirm({ title: 'T', description: 'D', closable: true });
    return dialogs.prompt({
      title: 'T',
      closable: true,
      field: { type: 'input', label: 'Name', defaultValue: 'abc' },
    });
  });

const expected: Record<Kind, Record<Way, unknown>> = {
  alert: { confirm: undefined, cancel: undefined, close: undefined, escape: undefined, unmount: undefined },
  confirm: { confirm: true, cancel: false, close: false, escape: false, unmount: false },
  prompt: { confirm: 'abc', cancel: undefined, close: undefined, escape: undefined, unmount: undefined },
};

describe('The answer of each dialog and each way of closing', () => {
  const table = (['alert', 'confirm', 'prompt'] as const).flatMap((kind) =>
    (['confirm', 'cancel', 'close', 'escape', 'unmount'] as const)
      .filter((way) => !(kind === 'alert' && way === 'cancel'))
      .map((way) => [kind, way] as const),
  );
  it.each(table)('%s closed by %s answers once with the table value', async (kind, way) => {
    const { unmount } = render(<Provider />);
    const results: unknown[] = [];
    void open(kind).then((result) => results.push(result));
    await screen.findByRole(kind === 'prompt' ? 'dialog' : 'alertdialog');
    if (way === 'confirm') await userEvent.click(must('confirm'));
    else if (way === 'cancel') await userEvent.click(must('cancel'));
    else if (way === 'close') await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    else if (way === 'escape') await userEvent.keyboard('{Escape}');
    else unmount();
    await waitFor(() => {
      expect(results).toHaveLength(1);
    });
    expect(results[0]).toBe(expected[kind][way]);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(results).toHaveLength(1);
  });

  it('answers a close on navigation as closed without an answer', async () => {
    render(<Provider />);
    const results: unknown[] = [];
    void call((dialogs) => dialogs.confirm({ title: 'T', description: 'D' })).then((result) => results.push(result));
    await screen.findByRole('alertdialog');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await waitFor(() => {
      expect(results).toEqual([false]);
    });
  });

  it('leaves the dialog open and unanswered on a press on the backdrop', async () => {
    render(<Provider />);
    const answer = track(call((dialogs) => dialogs.confirm({ title: 'T', description: 'D' })));
    const dialog = await screen.findByRole<HTMLDialogElement>('alertdialog');
    boxAt(dialog);
    pressOn(dialog, { clientX: 10, clientY: 10 });
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(dialog.open).toBe(true);
    expect(answer.settled()).toBe(false);
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('opens a second call above the first, and answers each on its own', async () => {
    render(<Provider />);
    const first = track(call((dialogs) => dialogs.confirm({ title: 'First', description: 'D' })));
    await screen.findByRole('alertdialog', { name: 'First' });
    const second = track(call((dialogs) => dialogs.alert({ title: 'Second', description: 'D' })));
    await screen.findByRole('alertdialog', { name: 'Second' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(second.settled()).toBe(true);
    });
    expect(first.settled()).toBe(false);
    expect(screen.getByRole('alertdialog', { name: 'First' })).toBeTruthy();
    expect(api()).toBeTruthy();
  });
});
