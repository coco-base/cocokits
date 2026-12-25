// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type ReactElement, type ReactNode } from 'react';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { MessageDialogConfigProvider, MessageDialogProvider, type MessageDialogApi } from '../index';
import { Grab, api, call, holder, must, openDialog, part, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
  Element.prototype.scrollIntoView = vi.fn();
});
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

type Kind = 'alert' | 'confirm' | 'prompt';
const open = (kind: Kind, extra: Record<string, unknown> = {}): Promise<unknown> =>
  call((dialogs: MessageDialogApi) => {
    if (kind === 'alert') return dialogs.alert({ title: 'T', description: 'D', ...extra });
    if (kind === 'confirm') return dialogs.confirm({ title: 'T', description: 'D', ...extra });
    return dialogs.prompt({ title: 'T', field: { type: 'input', label: 'Name' }, ...extra });
  });

function Shell({ children }: { readonly children?: ReactNode }): ReactElement {
  return (
    <StrictMode>
      <button>opener</button>
      {children}
    </StrictMode>
  );
}

describe('First focus and focus return', () => {
  const first: Record<Kind, string> = { alert: 'confirm', confirm: 'cancel', prompt: 'textbox' };
  const table = (['alert', 'confirm', 'prompt'] as const).flatMap((kind) =>
    [false, true].flatMap((closable) => [undefined, 'dialog'].map((autoFocus) => [kind, closable, autoFocus] as const)),
  );
  it.each(table)('%s, closable %s, autoFocus %s', async (kind, closable, autoFocus) => {
    render(
      <Shell>
        <MessageDialogProvider>
          <Grab />
        </MessageDialogProvider>
      </Shell>,
    );
    const opener = screen.getByRole('button', { name: 'opener' });
    opener.focus();
    void open(kind, { closable, ...(autoFocus === undefined ? {} : { autoFocus }) });
    const dialog = await screen.findByRole(kind === 'prompt' ? 'dialog' : 'alertdialog');
    await waitFor(() => {
      if (autoFocus === 'dialog') expect(document.activeElement).toBe(dialog);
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
    render(
      <Shell>
        <MessageDialogProvider>
          <Grab />
        </MessageDialogProvider>
      </Shell>,
    );
    screen.getByRole('button', { name: 'opener' }).focus();
    const answer = open('confirm', { restoreFocus: false });
    await screen.findByRole('alertdialog');
    await userEvent.keyboard('{Escape}');
    // The answer is reported after the close-focus step, so a wrong focus return has happened by now.
    await act(() => answer);
    expect(document.activeElement).not.toBe(screen.getByRole('button', { name: 'opener' }));
  });

  it('puts the first focus of a radio Prompt on the checked radio', async () => {
    render(
      <Shell>
        <MessageDialogProvider>
          <Grab />
        </MessageDialogProvider>
      </Shell>,
    );
    void call((dialogs) =>
      dialogs.prompt({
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
      }),
    );
    await screen.findByRole('dialog');
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Pro' }));
    });
  });
});

describe('Roles, names and axe', () => {
  it.each(['alert', 'confirm', 'prompt'] as const)('%s has no axe violation', async (kind) => {
    render(
      <main>
        <MessageDialogProvider>
          <Grab />
        </MessageDialogProvider>
      </main>,
    );
    void open(kind, { closable: true, icon: 'close' });
    await screen.findByRole(kind === 'prompt' ? 'dialog' : 'alertdialog');
    expect((await axe(document.body, { rules: { region: { enabled: false } } })).violations).toEqual([]);
  });

  it('names the close button by labels.close', async () => {
    render(
      <ConfigProvider messageDialog={{ labels: { close: 'Dismiss' } }}>
        <MessageDialogProvider>
          <Grab />
        </MessageDialogProvider>
      </ConfigProvider>,
    );
    void open('confirm', { closable: true });
    await screen.findByRole('alertdialog');
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
  });
});

describe('The config of the message dialogs', () => {
  const seen = (): { confirm: string; cancel: string; close: boolean; required: string } => ({
    confirm: part('confirm')?.textContent ?? '',
    cancel: part('cancel')?.textContent ?? '',
    close: document.querySelector('.cck-dialog__close') !== null,
    required: document.querySelector('.cck-field-error')?.textContent ?? '',
  });

  async function read(kind: Kind, extra: Record<string, unknown> = {}): Promise<ReturnType<typeof seen>> {
    void open(kind, extra);
    await screen.findByRole(kind === 'prompt' ? 'dialog' : 'alertdialog');
    if (kind === 'prompt') {
      await userEvent.click(must('confirm'));
      await waitFor(() => {
        expect(document.querySelector('.cck-field-error')?.textContent).not.toBe('');
      });
    }
    return seen();
  }

  const levels = {
    call: (children: ReactNode) => <MessageDialogProvider>{children}</MessageDialogProvider>,
    provider: (children: ReactNode) => (
      <MessageDialogConfigProvider closable labels={{ confirm: 'P-ok', cancel: 'P-no', required: 'P-req' }}>
        <MessageDialogProvider>{children}</MessageDialogProvider>
      </MessageDialogConfigProvider>
    ),
    app: (children: ReactNode) => (
      <ConfigProvider
        messageDialog={{ closable: true, labels: { confirm: 'A-ok', cancel: 'A-no', required: 'A-req' } }}
      >
        <MessageDialogProvider>{children}</MessageDialogProvider>
      </ConfigProvider>
    ),
    both: (children: ReactNode) => (
      <ConfigProvider messageDialog={{ labels: { confirm: 'A-ok', cancel: 'A-no' } }}>
        <MessageDialogConfigProvider labels={{ confirm: 'P-ok' }}>
          <MessageDialogProvider>{children}</MessageDialogProvider>
        </MessageDialogConfigProvider>
      </ConfigProvider>
    ),
  } as const;

  it('uses the defaults without any provider', async () => {
    render(levels.call(<Grab />));
    expect(await read('confirm')).toEqual({ confirm: 'OK', cancel: 'Cancel', close: false, required: '' });
  });

  it('reads the per-component provider, with the closable key and the required text', async () => {
    render(levels.provider(<Grab />));
    expect(await read('confirm')).toMatchObject({ confirm: 'P-ok', cancel: 'P-no', close: true });
    await userEvent.keyboard('{Escape}');
    await closedAgain();
    expect((await read('prompt', { field: { type: 'input', label: 'Name', required: true } })).required).toBe('P-req');
  });

  it('reads the app-wide provider, and a per-component provider wins key by key', async () => {
    const view = render(levels.app(<Grab />));
    expect(await read('alert')).toMatchObject({ confirm: 'A-ok', close: true });
    await userEvent.keyboard('{Escape}');
    await closedAgain();
    view.unmount();
    render(levels.both(<Grab />));
    expect(await read('confirm')).toMatchObject({ confirm: 'P-ok', cancel: 'A-no' });
  });

  it('lets the call win over every level', async () => {
    render(levels.provider(<Grab />));
    expect(await read('confirm', { confirmText: 'Call-ok', cancelText: 'Call-no', closable: false })).toMatchObject({
      confirm: 'Call-ok',
      cancel: 'Call-no',
      close: false,
    });
  });

  it('counts a config provider above the MessageDialogProvider, and not one between it and the caller', async () => {
    render(
      <MessageDialogProvider>
        <MessageDialogConfigProvider labels={{ confirm: 'Between' }}>
          <Grab />
        </MessageDialogConfigProvider>
      </MessageDialogProvider>,
    );
    expect((await read('alert')).confirm).toBe('OK');
    expect(holder.dialogs).toBe(api());
  });
});
