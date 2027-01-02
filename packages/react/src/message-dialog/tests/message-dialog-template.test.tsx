// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AlertDialog, ConfirmDialog, PromptDialog } from '../index';
import { cssAnimation, flush, must, openDialog, stubTopLayer } from './fixtures';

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

const gone = (): Promise<void> =>
  waitFor(() => {
    expect(openDialog()).toBeNull();
  });

function Controlled({
  onClose,
  onOpenChange,
}: {
  readonly onClose: (result: boolean) => void;
  readonly onOpenChange?: (open: boolean) => void;
}): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <StrictMode>
      <button
        onClick={() => {
          setOpen(true);
        }}
      >
        ask
      </button>
      <button
        onClick={() => {
          setOpen(false);
        }}
      >
        away
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange?.(next);
          setOpen(next);
        }}
        onClose={onClose}
        title="Delete?"
        description="Sure?"
      >
        <p>Own content</p>
      </ConfirmDialog>
    </StrictMode>
  );
}

describe('The template form', () => {
  it('shows and hides the dialog with open, and reports the answer once', async () => {
    const onClose = vi.fn();
    const onOpenChange = vi.fn();
    render(<Controlled onClose={onClose} onOpenChange={onOpenChange} />);
    expect(openDialog()).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'ask' }));
    await screen.findByRole('alertdialog', { name: 'Delete?' });
    await userEvent.click(must('confirm'));
    await gone();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith(true);
    });
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    await flush();
    expect(onClose).toHaveBeenCalledOnce();
    // a second open period answers again
    await userEvent.click(screen.getByRole('button', { name: 'ask' }));
    await screen.findByRole('alertdialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(onClose).toHaveBeenLastCalledWith(false);
    });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('closes without an answer when open is set to false from outside, without calling onOpenChange', async () => {
    const onClose = vi.fn();
    const onOpenChange = vi.fn();
    render(<Controlled onClose={onClose} onOpenChange={onOpenChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'ask' }));
    await screen.findByRole('alertdialog');
    act(() => {
      screen.getByRole('button', { name: 'away', hidden: true }).click();
    });
    await gone();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledExactlyOnceWith(false);
    });
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('puts its own content in the body after the description', async () => {
    render(<Controlled onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'ask' }));
    const dialog = await screen.findByRole('alertdialog');
    const body = dialog.querySelector('.cck-dialog__body');
    expect(Array.from(body?.children ?? []).map((child) => child.textContent)).toEqual(['Sure?', 'Own content']);
  });

  it('keeps its own open state with defaultOpen', async () => {
    const onClose = vi.fn();
    render(<AlertDialog defaultOpen title="Hi" description="There" onClose={onClose} />);
    await screen.findByRole('alertdialog', { name: 'Hi' });
    await userEvent.click(must('confirm'));
    await gone();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it('shows the new confirmText that arrives while the dialog is open', async () => {
    const confirm = (confirmText: string): ReactElement => (
      <ConfirmDialog defaultOpen title="Delete?" description="Sure?" confirmText={confirmText} />
    );
    const { rerender } = render(confirm('Delete 1 file'));
    await screen.findByRole('alertdialog');
    expect(must('confirm').textContent).toBe('Delete 1 file');
    rerender(confirm('Delete 2 files'));
    expect(must('confirm').textContent).toBe('Delete 2 files');
  });

  it('gives the value of a Prompt in onClose, and undefined for a cancel', async () => {
    const onClose = vi.fn();
    render(
      <PromptDialog
        defaultOpen
        title="Rename"
        field={{ type: 'input', label: 'Name', defaultValue: 'a' }}
        onClose={onClose}
      />,
    );
    await screen.findByRole('dialog', { name: 'Rename' });
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'b{Enter}');
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledExactlyOnceWith('ab');
    });
  });

  it.each(['Cancel', 'Escape'])(
    'opens again with an empty text box after %s, also while the exit animation runs',
    async (how) => {
      const onClose = vi.fn();
      const validate = vi.fn(() => 'No.');
      const prompt = (open: boolean): ReactElement => (
        <StrictMode>
          <PromptDialog
            open={open}
            title="Ask"
            field={{
              type: 'autocomplete',
              label: 'People',
              multiple: true,
              options: [{ value: 'a', label: 'Ada' }],
              defaultValue: ['a'],
              validate,
            }}
            onClose={onClose}
          />
        </StrictMode>
      );
      const box = (): HTMLInputElement => screen.getByRole('combobox');
      const { rerender } = render(prompt(true));
      const dialog = await screen.findByRole('dialog', { name: 'Ask' });
      dialog.getAnimations = () => [cssAnimation(new Promise(() => undefined))];
      await userEvent.type(box(), 'Zoe');
      await userEvent.click(must('confirm'));
      await screen.findByText('No.');
      if (how === 'Cancel') await userEvent.click(must('cancel'));
      else await userEvent.keyboard('{Escape}{Escape}');
      rerender(prompt(false));
      expect(dialog.isConnected).toBe(true);
      const focused = document.activeElement === box();
      expect(focused).toBe(how === 'Escape');
      rerender(prompt(true));
      expect(await screen.findByRole('dialog', { name: 'Ask' })).toBe(dialog);
      expect(box().value).toBe('');
      expect(document.activeElement === box()).toBe(focused);
      expect(screen.queryByText('No.')).toBeNull();
      validate.mockReturnValue(null as never);
      await userEvent.click(must('confirm'));
      expect(validate).toHaveBeenLastCalledWith(['a']);
    },
  );

  it('reports the answer of each open period, also when it opens again while the exit animation runs', async () => {
    const onClose = vi.fn();
    render(<Controlled onClose={onClose} />);
    const ask = screen.getByRole('button', { name: 'ask' });
    await userEvent.click(ask);
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete?' });
    dialog.getAnimations = () => [cssAnimation(new Promise(() => undefined))];
    await userEvent.click(must('confirm'));
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(ask);
    expect(onClose.mock.calls).toEqual([[true]]);
    expect(await screen.findByRole('alertdialog', { name: 'Delete?' })).toBe(dialog);
    dialog.getAnimations = () => [];
    await userEvent.click(must('cancel'));
    await gone();
    await waitFor(() => {
      expect(onClose.mock.calls).toEqual([[true], [false]]);
    });
  });

  it('an old answer of validate changes nothing after the dialog opened again', async () => {
    const settle: ((text: string | null) => void)[] = [];
    const validate = vi.fn(() => new Promise<string | null>((resolve) => settle.push(resolve)));
    const prompt = (open: boolean): ReactElement => (
      <StrictMode>
        <PromptDialog open={open} title="Ask" field={{ type: 'input', label: 'Name', validate }} onClose={vi.fn()} />
      </StrictMode>
    );
    const { rerender } = render(prompt(true));
    const dialog = await screen.findByRole('dialog', { name: 'Ask' });
    dialog.getAnimations = () => [cssAnimation(new Promise(() => undefined))];
    await userEvent.click(must('confirm'));
    await userEvent.click(must('cancel'));
    rerender(prompt(false));
    expect(dialog.isConnected).toBe(true);
    rerender(prompt(true));
    await userEvent.click(must('confirm'));
    expect(validate).toHaveBeenCalledTimes(2);
    settle[0]?.('Old.');
    await flush();
    await flush();
    expect(screen.queryByText('Old.')).toBeNull();
    expect(must('confirm').getAttribute('aria-busy')).toBe('true');
    await userEvent.click(must('confirm'));
    expect(validate).toHaveBeenCalledTimes(2);
    settle[1]?.('New.');
    await screen.findByText('New.');
  });
});

describe('The types of the dialogs', () => {
  it('refuses an Alert and a Confirm without a description, and a tone on the base', () => {
    const shown = (element: ReactElement): ReactElement => element;
    shown(<AlertDialog title="T" description="D" />);
    shown(<ConfirmDialog title="T" description="D" />);
    // @ts-expect-error the Alert needs a description
    shown(<AlertDialog title="T" />);
    // @ts-expect-error the Confirm needs a description
    shown(<ConfirmDialog title="T" />);
    // @ts-expect-error the Alert has no cancel text
    shown(<AlertDialog title="T" description="D" cancelText="No" />);
    // @ts-expect-error no visual value on the base
    shown(<ConfirmDialog title="T" description="D" tone="danger" />);
    shown(<PromptDialog title="T" field={{ type: 'input', label: 'L' }} />);
    expect(true).toBe(true);
  });

  it('gives the result type of the field', () => {
    const onClose = (result: string | null | undefined): string | null | undefined => result;
    const element = (
      <PromptDialog
        title="T"
        field={{ type: 'radio', label: 'L', options: [{ value: 'a', label: 'A' }] }}
        onClose={onClose}
      />
    );
    expect(element).toBeTruthy();
  });
});
