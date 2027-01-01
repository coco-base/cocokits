// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageDialogProvider, useMessageDialog } from '../../message-dialog';
import { Dialog } from '../index';
import { button, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

type State = Readonly<Record<'first' | 'inner' | 'next', boolean>>;
const CLOSED: State = { first: false, inner: false, next: false };

/** Changes the state of the page from outside it. */
let changePage: (patch: Partial<State>) => void = () => undefined;

/** Two dialogs next to each other, and one inside the first. Only the next one can have a trigger. */
function Page({
  nextModal = true,
  refuseFirst = false,
  nextTrigger = false,
}: {
  readonly nextModal?: boolean;
  readonly refuseFirst?: boolean;
  readonly nextTrigger?: boolean;
}): ReactElement {
  const [state, setState] = useState(CLOSED);
  const messages = useMessageDialog();
  const change = (patch: Partial<State>): void => {
    setState((old) => ({ ...old, ...patch }));
  };
  useEffect(() => {
    changePage = change;
  });
  const dialog = (name: keyof State, content: ReactNode): ReactElement => (
    <Dialog.Root
      open={state[name]}
      modal={name !== 'next' || nextModal}
      onOpenChange={(open, details) => {
        if (name === 'first' && refuseFirst) details.cancel();
        else change({ [name]: open });
      }}
    >
      {name === 'next' && nextTrigger ? <Dialog.Trigger>Open the next</Dialog.Trigger> : null}
      <Dialog.Content aria-label={name}>{content}</Dialog.Content>
    </Dialog.Root>
  );
  return (
    <>
      <button
        onClick={() => {
          change({ first: true });
        }}
      >
        Start
      </button>
      {dialog(
        'first',
        <>
          <button
            onClick={() => {
              change({ first: false, next: true });
            }}
          >
            Close this and open the next
          </button>
          <button
            onClick={() => {
              void messages.confirm({ title: 'Sure?', description: 'It is gone then.' });
              change({ first: false });
            }}
          >
            Close this and ask
          </button>
          {dialog('inner', <button>in inner</button>)}
        </>,
      )}
      {dialog('next', <button>in next</button>)}
    </>
  );
}

const show = (props: Parameters<typeof Page>[0] = {}): void => {
  render(
    <StrictMode>
      <MessageDialogProvider>
        <Page {...props} />
      </MessageDialogProvider>
    </StrictMode>,
  );
};

const openNames = (): (string | null)[] =>
  [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].map((element) =>
    element.getAttribute('aria-label'),
  );

const becomes = (...names: string[]): Promise<void> =>
  waitFor(() => {
    expect(openNames().sort()).toEqual([...names].sort());
    expect(document.querySelectorAll('[popover]')).toHaveLength(names.length);
  });

const focused = (name: string): Promise<void> =>
  waitFor(() => {
    expect(document.activeElement).toBe(button(name));
  });

/** Changes the state and lets the page settle. */
const set = (patch: Partial<State>): Promise<void> =>
  act(async () => {
    changePage(patch);
    await Promise.resolve();
  });

describe('a dialog that opens while another one closes', () => {
  it('replaces the first dialog in the same handler, and gives the focus back to the opener of the first', async () => {
    show();
    await userEvent.click(button('Start'));
    await userEvent.click(button('Close this and open the next'));
    await becomes('next');
    expect(screen.getByRole<HTMLDialogElement>('dialog', { name: 'next' }).matches(':modal')).toBe(true);
    await focused('in next');
    await userEvent.keyboard('{Escape}');
    await becomes();
    await focused('Start');
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('gives the focus back to the opener of the first, not to the own trigger that nobody pressed', async () => {
    show({ nextTrigger: true });
    await userEvent.click(button('Start'));
    await userEvent.click(button('Close this and open the next'));
    await becomes('next');
    await focused('in next');
    await userEvent.keyboard('{Escape}');
    await becomes();
    await focused('Start');
  });

  it('takes the place of an inner dialog', async () => {
    show();
    await userEvent.click(button('Start'));
    await set({ inner: true });
    await focused('in inner');
    await set({ inner: false, next: true });
    await becomes('first', 'next');
    await focused('in next');
    await userEvent.keyboard('{Escape}');
    await becomes('first');
    await focused('Close this and open the next');
  });

  it('stays when the dialog that had the focus closes later', async () => {
    show();
    await userEvent.click(button('Start'));
    await set({ next: true });
    await becomes('first', 'next');
    await set({ first: false });
    await becomes('next');
    await focused('in next');
    await userEvent.keyboard('{Escape}');
    await becomes();
    await focused('Start');
  });

  it('opens above a first dialog that refuses to close', async () => {
    show({ refuseFirst: true });
    await userEvent.click(button('Start'));
    await set({ next: true });
    const first = screen.getByRole<HTMLDialogElement>('dialog', { name: 'first' });
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    act(() => {
      first.close();
    });
    await waitFor(() => {
      expect(first.open).toBe(true);
    });
    // The first one goes back below the next one, which keeps the focus.
    expect(showModal.mock.contexts.map((element) => (element as Element).getAttribute('aria-label'))).toEqual([
      'first',
      'next',
    ]);
    await focused('in next');
    await becomes('first', 'next');
  });

  it('works for a message dialog', async () => {
    show();
    await userEvent.click(button('Start'));
    await userEvent.click(button('Close this and ask'));
    await waitFor(() => {
      expect(openNames()).toEqual([null]);
    });
    await userEvent.keyboard('{Escape}');
    await becomes();
    await focused('Start');
  });

  it('works for a next dialog that is not modal', async () => {
    show({ nextModal: false });
    await userEvent.click(button('Start'));
    await userEvent.click(button('Close this and open the next'));
    await becomes('next');
    await focused('in next');
    expect(screen.getByRole<HTMLDialogElement>('dialog', { name: 'next' }).matches(':modal')).toBe(false);
  });

  it('goes away with the dialog it is declared in', async () => {
    show();
    await userEvent.click(button('Start'));
    await set({ inner: true });
    await set({ first: false });
    await becomes();
    await focused('Start');
  });
});
