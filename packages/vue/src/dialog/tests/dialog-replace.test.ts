// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, render, screen } from '@testing-library/vue';
import { defineComponent, h, reactive, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageDialogProvider, useMessageDialog } from '../../message-dialog';
import { DialogContent, DialogRoot } from '../index';
import { button, settle, stubOverlayBrowser, view } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

type Name = 'first' | 'inner' | 'next';

/** Two dialogs next to each other, and one inside the first. None has a trigger. */
function show(
  options: { nextModal?: boolean; nextStays?: boolean; refuseFirst?: boolean; forceMount?: boolean } = {},
): Record<Name, boolean> {
  const state = reactive<Record<Name, boolean>>({ first: false, inner: false, next: false });
  const dialog = (name: Name, content: () => VNode[]): VNode =>
    h(
      DialogRoot,
      {
        open: state[name],
        modal: name !== 'next' || options.nextModal !== false,
        disableClose: name === 'next' && options.nextStays === true,
        closePredicate: () => name !== 'first' || !options.refuseFirst,
        'onUpdate:open': (open: boolean) => {
          state[name] = open;
        },
      },
      () => h(DialogContent, { 'aria-label': name, forceMount: options.forceMount }, content),
    );
  const Page = defineComponent(() => {
    const messages = useMessageDialog();
    const closeAndOpen = (): void => {
      state.first = false;
      state.next = true;
    };
    const closeAndAsk = (): void => {
      void messages.confirm({ title: 'Sure?', description: 'It is gone then.' });
      state.first = false;
    };
    return () => [
      h('button', { onClick: () => (state.first = true) }, 'Start'),
      dialog('first', () => [
        h('button', { onClick: closeAndOpen }, 'Close this and open the next'),
        h('button', { onClick: closeAndAsk }, 'Close this and ask'),
        dialog('inner', () => [h('button', 'in inner')]),
      ]),
      dialog('next', () => [h('button', 'in next')]),
    ];
  });
  render(view(() => [h(MessageDialogProvider, null, () => h(Page))]));
  return state;
}

function expectOpen(...names: (Name | null)[]): void {
  const open = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')];
  expect(open.map((element) => element.getAttribute('aria-label')).sort()).toEqual([...names].sort());
  expect(document.querySelectorAll('[popover]')).toHaveLength(names.length);
}

async function click(name: string): Promise<void> {
  await userEvent.click(button(name));
  await settle();
}

async function escape(): Promise<void> {
  await userEvent.keyboard('{Escape}');
  await settle();
}

describe('a dialog that opens while another one closes', () => {
  it('replaces the first dialog in the same handler, and gives the focus back to the opener of the first', async () => {
    show();
    await click('Start');
    await click('Close this and open the next');
    expectOpen('next');
    expect(screen.getByRole('dialog', { name: 'next' }).matches(':modal')).toBe(true);
    expect(document.activeElement).toBe(button('in next'));
    await escape();
    expectOpen();
    expect(document.activeElement).toBe(button('Start'));
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('takes the place of an inner dialog', async () => {
    const state = show();
    await click('Start');
    state.inner = true;
    await settle();
    expect(document.activeElement).toBe(button('in inner'));
    Object.assign(state, { inner: false, next: true });
    await settle();
    expectOpen('first', 'next');
    expect(document.activeElement).toBe(button('in next'));
    await escape();
    expectOpen('first');
    expect(document.activeElement).toBe(button('Close this and open the next'));
  });

  it('stays when the dialog that had the focus closes later', async () => {
    const state = show();
    await click('Start');
    state.next = true;
    await settle();
    expectOpen('first', 'next');
    state.first = false;
    await settle();
    expectOpen('next');
    expect(document.activeElement).toBe(button('in next'));
    await escape();
    expectOpen();
    expect(document.activeElement).toBe(button('Start'));
  });

  it('opens above a first dialog that refuses to close', async () => {
    const state = show({ refuseFirst: true });
    await click('Start');
    state.next = true;
    await settle();
    const first = screen.getByRole<HTMLDialogElement>('dialog', { name: 'first' });
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    first.close();
    await settle();
    // The first one goes back below the next one, which keeps the focus.
    expect(showModal.mock.contexts.map((element) => (element as Element).getAttribute('aria-label'))).toEqual([
      'first',
      'next',
    ]);
    expect(document.activeElement).toBe(button('in next'));
    expectOpen('first', 'next');
  });

  it('works for a message dialog', async () => {
    show();
    await click('Start');
    await click('Close this and ask');
    expectOpen(null);
    await escape();
    expectOpen();
    expect(document.activeElement).toBe(button('Start'));
  });

  it('works for a next dialog that is not modal', async () => {
    show({ nextModal: false });
    await click('Start');
    await click('Close this and open the next');
    expectOpen('next');
    expect(document.activeElement).toBe(button('in next'));
    expect(screen.getByRole('dialog', { name: 'next' }).matches(':modal')).toBe(false);
  });

  it('goes away with the dialog it is declared in', async () => {
    const state = show();
    await click('Start');
    state.inner = true;
    await settle();
    state.first = false;
    await settle();
    expectOpen();
    expect(document.activeElement).toBe(button('Start'));
  });

  it('works for dialogs that stay in the document', async () => {
    const state = show({ forceMount: true });
    await click('Start');
    expect(screen.getByRole<HTMLDialogElement>('dialog', { name: 'first' }).open).toBe(true);
    await click('Close this and open the next');
    expect(screen.getByRole<HTMLDialogElement>('dialog', { name: 'next' }).open).toBe(true);
    expect(document.activeElement).toBe(button('in next'));
    state.next = false;
    await settle();
    expect(document.querySelector('dialog[open]')).toBeNull();
  });

  it('returns the focus after a press outside that did not close the dialog', async () => {
    const state = show({ nextModal: false, nextStays: true });
    button('Start').focus();
    state.next = true;
    await settle();
    await userEvent.click(document.body);
    await settle();
    expectOpen('next');
    button('in next').focus();
    state.next = false;
    await settle();
    expect(document.activeElement).toBe(button('Start'));
  });
});
