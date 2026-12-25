// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, render, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, type VNode } from 'vue';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { providing } from '../../internal/tests/config-levels';
import { MessageDialogProvider, provideMessageDialogConfig } from '../index';
import { Grab, api, holder, mountProvider, must, openDialog, part, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

const closedAgain = (): Promise<void> =>
  waitFor(() => {
    expect(openDialog()).toBeNull();
  });

type Kind = 'alert' | 'confirm' | 'prompt';
const open = (kind: Kind, extra: Record<string, unknown> = {}): Promise<unknown> => {
  const dialogs = api();
  if (kind === 'alert') return dialogs.alert({ title: 'T', description: 'D', ...extra });
  if (kind === 'confirm') return dialogs.confirm({ title: 'T', description: 'D', ...extra });
  return dialogs.prompt({ title: 'T', field: { type: 'input', label: 'Name' }, ...extra });
};

describe('First focus and focus return', () => {
  const first: Record<Kind, string> = { alert: 'confirm', confirm: 'cancel', prompt: 'textbox' };
  const table = (['alert', 'confirm', 'prompt'] as const).flatMap((kind) =>
    [false, true].flatMap((closable) => [undefined, 'dialog'].map((autoFocus) => [kind, closable, autoFocus] as const)),
  );
  it.each(table)('%s, closable %s, autoFocus %s', async (kind, closable, autoFocus) => {
    mountProvider();
    const opener = screen.getByRole('button', { name: 'before' });
    opener.focus();
    void open(kind, { closable, ...(autoFocus === undefined ? {} : { autoFocus }) });
    const dialog = await screen.findByRole(kind === 'prompt' ? 'dialog' : 'alertdialog');
    await waitFor(() => {
      // The native focusing steps (not emulated by jsdom) focus a dialog that has `autofocus`.
      if (autoFocus === 'dialog') expect(dialog.hasAttribute('autofocus')).toBe(true);
      else if (first[kind] === 'textbox') expect(document.activeElement).toBe(screen.getByRole('textbox'));
      else expect(document.activeElement).toBe(part(first[kind] as 'confirm' | 'cancel'));
    });
    await userEvent.keyboard('{Escape}');
    await closedAgain();
    await waitFor(() => {
      expect(document.activeElement).toBe(opener);
    });
  });

  it('keeps the focus where it is with restoreFocus false', async () => {
    mountProvider();
    screen.getByRole('button', { name: 'before' }).focus();
    const answer = open('confirm', { restoreFocus: false });
    await screen.findByRole('alertdialog');
    await userEvent.keyboard('{Escape}');
    // The answer is reported after the close-focus step, which runs a frame after the dialog has left.
    await answer;
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: 'before' }));
  });

  it('puts the first focus of a radio Prompt on the checked radio', async () => {
    mountProvider();
    void api().prompt({
      title: 'T',
      closable: true,
      field: {
        type: 'radio',
        label: 'Plan',
        defaultValue: 'pro',
        options: [
          { value: 'free', label: 'Free' },
          { value: 'pro', label: 'Pro' },
        ],
      },
    });
    await screen.findByRole('dialog');
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Pro' }));
    });
  });
});

describe('Roles, names and axe', () => {
  it.each(['alert', 'confirm', 'prompt'] as const)('%s has no axe violation', async (kind) => {
    render(
      defineComponent({
        setup: () => () => h('main', [h(MessageDialogProvider, null, () => h(Grab))]),
      }),
    );
    void open(kind, { closable: true, icon: 'close' });
    await screen.findByRole(kind === 'prompt' ? 'dialog' : 'alertdialog');
    expect((await axe(document.body, { rules: { region: { enabled: false } } })).violations).toEqual([]);
  });

  it('writes the roles, the title and the description links', async () => {
    mountProvider();
    void open('prompt');
    const prompt = await screen.findByRole('dialog', { name: 'T' });
    expect(prompt.hasAttribute('role')).toBe(false);
    expect(prompt.hasAttribute('aria-describedby')).toBe(false);
    await userEvent.click(must('cancel'));
    await closedAgain();
    void open('alert');
    const alert = await screen.findByRole('alertdialog', { name: 'T' });
    expect(alert.getAttribute('aria-describedby')).toBe(screen.getByText('D').id);
  });

  it('names the close button by labels.close', async () => {
    render(
      defineComponent({
        setup: () => () =>
          providing(
            () => {
              provideConfig({ messageDialog: { labels: { close: 'Dismiss' } } });
            },
            () => h(MessageDialogProvider, null, () => h(Grab)),
          ),
      }),
    );
    void open('confirm', { closable: true });
    await screen.findByRole('alertdialog');
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
  });
});

describe('The config of the message dialogs', () => {
  const seen = (): { confirm: string; cancel: string; close: boolean; required: string } => ({
    confirm: part('confirm')?.textContent.trim() ?? '',
    cancel: part('cancel')?.textContent.trim() ?? '',
    close: document.querySelector('.cck-dialog__close') !== null,
    required: document.querySelector('.cck-field-error')?.textContent.trim() ?? '',
  });

  async function read(kind: Kind, extra: Record<string, unknown> = {}): Promise<ReturnType<typeof seen>> {
    void open(kind, extra);
    await screen.findByRole(kind === 'prompt' ? 'dialog' : 'alertdialog');
    if (kind === 'prompt') {
      await userEvent.click(must('confirm'));
      await waitFor(() => {
        expect(document.querySelector('.cck-field-error')?.textContent.trim()).not.toBe('');
      });
    }
    return seen();
  }

  const grab = (): VNode => h(Grab);
  const levels = {
    call: () => h(MessageDialogProvider, null, grab),
    provider: () =>
      providing(
        () => {
          provideMessageDialogConfig({
            closable: true,
            labels: { confirm: 'P-ok', cancel: 'P-no', required: 'P-req' },
          });
        },
        () => h(MessageDialogProvider, null, grab),
      ),
    app: () =>
      providing(
        () => {
          provideConfig({
            messageDialog: { closable: true, labels: { confirm: 'A-ok', cancel: 'A-no', required: 'A-req' } },
          });
        },
        () => h(MessageDialogProvider, null, grab),
      ),
    both: () =>
      providing(
        () => {
          provideConfig({ messageDialog: { labels: { confirm: 'A-ok', cancel: 'A-no' } } });
        },
        () =>
          providing(
            () => {
              provideMessageDialogConfig({ labels: { confirm: 'P-ok' } });
            },
            () => h(MessageDialogProvider, null, grab),
          ),
      ),
  } as const;
  const mountLevel = (level: keyof typeof levels): ReturnType<typeof render> =>
    render(defineComponent({ setup: () => levels[level] }));

  it('uses the defaults without any provider', async () => {
    mountLevel('call');
    expect(await read('confirm')).toEqual({ confirm: 'OK', cancel: 'Cancel', close: false, required: '' });
  });

  it('reads the per-component provider, with the closable key and the required text', async () => {
    mountLevel('provider');
    expect(await read('confirm')).toMatchObject({ confirm: 'P-ok', cancel: 'P-no', close: true });
    await userEvent.keyboard('{Escape}');
    await closedAgain();
    expect((await read('prompt', { field: { type: 'input', label: 'Name', required: true } })).required).toBe('P-req');
  });

  it('reads the app-wide provider, and a per-component provider wins key by key', async () => {
    const view = mountLevel('app');
    expect(await read('alert')).toMatchObject({ confirm: 'A-ok', close: true });
    await userEvent.keyboard('{Escape}');
    await closedAgain();
    view.unmount();
    mountLevel('both');
    expect(await read('confirm')).toMatchObject({ confirm: 'P-ok', cancel: 'A-no' });
  });

  it('lets the call win over every level', async () => {
    mountLevel('provider');
    expect(await read('confirm', { confirmText: 'Call-ok', cancelText: 'Call-no', closable: false })).toMatchObject({
      confirm: 'Call-ok',
      cancel: 'Call-no',
      close: false,
    });
  });

  it('counts a config provider above the MessageDialogProvider, and not one between it and the caller', async () => {
    render(
      defineComponent({
        setup: () => () =>
          h(MessageDialogProvider, null, () =>
            providing(
              () => {
                provideMessageDialogConfig({ labels: { confirm: 'Between' } });
              },
              () => h(Grab),
            ),
          ),
      }),
    );
    expect((await read('alert')).confirm).toBe('OK');
    expect(holder.dialogs).toBe(api());
  });
});
