// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, render, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, ref, type Component } from 'vue';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { AlertDialog, ConfirmDialog, PromptDialog, type MessageDialogApi } from '../index';
import { flush, must, openDialog, stubTopLayer } from './fixtures';

/** A running CSS animation as `getAnimations()` returns it: the exit animation presence waits for. */
const cssAnimation = (finished: Promise<unknown>): Animation =>
  ({
    finished,
    animationName: 'exit',
    playState: 'running',
    effect: { getComputedTiming: () => ({ endTime: 300 }) },
  }) as unknown as Animation;

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

const gone = (): Promise<void> =>
  waitFor(() => {
    expect(openDialog()).toBeNull();
  });

/** A Confirm bound with `v-model:open`, with two buttons that set the state from outside. */
function controlled(onClose: (result: boolean) => void, onUpdate?: (open: boolean) => void) {
  return defineComponent({
    setup() {
      const open = ref(false);
      return () => [
        h('button', { onClick: () => (open.value = true) }, 'ask'),
        h('button', { onClick: () => (open.value = false) }, 'away'),
        h(
          // The lint program types the SFC loosely: the props below are checked by `vue-tsc`.
          ConfirmDialog as Component,
          {
            title: 'Delete?',
            description: 'Sure?',
            open: open.value,
            'onUpdate:open': (next: boolean) => {
              onUpdate?.(next);
              open.value = next;
            },
            onClose,
          },
          () => h('p', 'Own content'),
        ),
      ];
    },
  });
}

describe('The template form', () => {
  it('shows and hides the dialog with open, and reports the answer once', async () => {
    const onClose = vi.fn();
    const onUpdate = vi.fn();
    render(controlled(onClose, onUpdate));
    expect(openDialog()).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'ask' }));
    await screen.findByRole('alertdialog', { name: 'Delete?' });
    await userEvent.click(must('confirm'));
    await gone();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledWith(true);
    });
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith(false);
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

  it('closes without an answer when open is set to false from outside, without update:open', async () => {
    const onClose = vi.fn();
    const onUpdate = vi.fn();
    render(controlled(onClose, onUpdate));
    await userEvent.click(screen.getByRole('button', { name: 'ask' }));
    await screen.findByRole('alertdialog');
    screen.getByRole<HTMLButtonElement>('button', { name: 'away', hidden: true }).click();
    await gone();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledExactlyOnceWith(false);
    });
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('puts its own content in the body after the description', async () => {
    render(controlled(vi.fn()));
    await userEvent.click(screen.getByRole('button', { name: 'ask' }));
    const dialog = await screen.findByRole('alertdialog');
    const body = dialog.querySelector('.cck-dialog__body');
    expect(Array.from(body?.children ?? []).map((child) => child.textContent)).toEqual(['Sure?', 'Own content']);
  });

  it('keeps its own open state with defaultOpen', async () => {
    const onClose = vi.fn();
    render(
      defineComponent({
        setup: () => () => h(AlertDialog, { defaultOpen: true, title: 'Hi', description: 'There', onClose }),
      }),
    );
    await screen.findByRole('alertdialog', { name: 'Hi' });
    await userEvent.click(must('confirm'));
    await gone();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  it('shows the new confirmText that arrives while the dialog is open', async () => {
    const confirmText = ref('Delete 1 file');
    render(
      defineComponent({
        setup: () => () =>
          h(ConfirmDialog as Component, {
            defaultOpen: true,
            title: 'Delete?',
            description: 'Sure?',
            confirmText: confirmText.value,
          }),
      }),
    );
    await screen.findByRole('alertdialog');
    expect(must('confirm').textContent.trim()).toBe('Delete 1 file');
    confirmText.value = 'Delete 2 files';
    await flush();
    expect(must('confirm').textContent.trim()).toBe('Delete 2 files');
  });

  it('gives the value of a Prompt in close, and nothing for a Prompt that was cancelled', async () => {
    const onClose = vi.fn();
    render(
      defineComponent({
        setup: () => () =>
          h(PromptDialog, {
            defaultOpen: true,
            title: 'Rename',
            field: { type: 'input', label: 'Name', defaultValue: 'a' },
            onClose,
          }),
      }),
    );
    await screen.findByRole('dialog', { name: 'Rename' });
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'b{Enter}');
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledExactlyOnceWith('ab');
    });
  });

  it('opens again with the start value of the field', async () => {
    const results: unknown[] = [];
    const open = ref(true);
    render(
      defineComponent({
        setup: () => () =>
          h(PromptDialog, {
            title: 'Rename',
            field: { type: 'input', label: 'Name', defaultValue: 'a' },
            open: open.value,
            'onUpdate:open': (next: boolean) => (open.value = next),
            onClose: (result: unknown) => results.push(result),
          }),
      }),
    );
    await screen.findByRole('dialog', { name: 'Rename' });
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'b');
    await userEvent.click(must('cancel'));
    await gone();
    await waitFor(() => {
      expect(results).toEqual([undefined]);
    });
    open.value = true;
    await screen.findByRole('dialog', { name: 'Rename' });
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Name' }).value).toBe('a');
  });

  it.each(['Cancel', 'Escape'])(
    'opens again with an empty text box after %s, also while the exit animation runs',
    async (how) => {
      const validate = vi.fn((): string | null => 'No.');
      const open = ref(true);
      render(
        defineComponent({
          setup: () => () =>
            h(PromptDialog as Component, {
              title: 'Ask',
              field: {
                type: 'autocomplete',
                label: 'People',
                multiple: true,
                options: [{ value: 'a', label: 'Ada' }],
                defaultValue: ['a'],
                validate,
              },
              open: open.value,
              'onUpdate:open': (next: boolean) => (open.value = next),
            }),
        }),
      );
      const box = (): HTMLInputElement => screen.getByRole('combobox');
      const dialog = await screen.findByRole('dialog', { name: 'Ask' });
      dialog.getAnimations = () => [cssAnimation(new Promise(() => undefined))];
      await userEvent.type(box(), 'Zoe');
      await userEvent.click(must('confirm'));
      await screen.findByText('No.');
      if (how === 'Cancel') await userEvent.click(must('cancel'));
      else await userEvent.keyboard('{Escape}{Escape}');
      expect(open.value).toBe(false);
      await flush();
      expect(dialog.isConnected).toBe(true);
      const focused = document.activeElement === box();
      expect(focused).toBe(how === 'Escape');
      open.value = true;
      await flush();
      expect(await screen.findByRole('dialog', { name: 'Ask' })).toBe(dialog);
      expect(box().value).toBe('');
      expect(document.activeElement === box()).toBe(focused);
      expect(screen.queryByText('No.')).toBeNull();
      validate.mockReturnValue(null);
      await userEvent.click(must('confirm'));
      expect(validate).toHaveBeenLastCalledWith(['a']);
    },
  );

  it('reports the answer of each open period, also when it opens again while the exit animation runs', async () => {
    const onClose = vi.fn();
    render(controlled(onClose));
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
    const open = ref(true);
    render(
      defineComponent({
        setup: () => () =>
          h(PromptDialog as Component, {
            title: 'Ask',
            field: { type: 'input', label: 'Name', validate },
            open: open.value,
            'onUpdate:open': (next: boolean) => (open.value = next),
          }),
      }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Ask' });
    dialog.getAnimations = () => [cssAnimation(new Promise(() => undefined))];
    await userEvent.click(must('confirm'));
    await userEvent.click(must('cancel'));
    await flush();
    expect(dialog.isConnected).toBe(true);
    open.value = true;
    await flush();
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
    h(AlertDialog, { title: 'T', description: 'D' });
    h(ConfirmDialog, { title: 'T', description: 'D' });
    // @ts-expect-error the Alert needs a description
    h(AlertDialog, { title: 'T' });
    // @ts-expect-error the Confirm needs a description
    h(ConfirmDialog, { title: 'T' });
    // The base has no visual value: neither a prop nor an option of a call.
    expectTypeOf<InstanceType<typeof ConfirmDialog>['$props']>().not.toHaveProperty('tone');
    const dialogs = null as unknown as MessageDialogApi;
    // @ts-expect-error no visual value on the base call
    const refused = (): Promise<boolean> => dialogs.confirm({ title: 'T', description: 'D', tone: 'danger' });
    expect(refused).toBeTypeOf('function');
    h(PromptDialog, { title: 'T', field: { type: 'input', label: 'L' } });
    expect(true).toBe(true);
  });
});
