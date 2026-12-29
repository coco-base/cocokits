import { screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubOverlayApis } from './overlay-stubs';
import type { MessageDialogField } from '../index';
import { dialogElement, maybePart, must, part, setup, type AnyRef } from './fixtures';

beforeEach(() => {
  stubOverlayApis();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
  document.body.innerHTML = '';
});

async function open(field: MessageDialogField<unknown>): Promise<{ ref: AnyRef; seen: unknown[] }> {
  const host = await setup();
  const ref = host.dialogs.prompt({ title: 'Ask', field });
  const seen: unknown[] = [];
  ref.afterClosed().subscribe((value) => seen.push(value));
  await dialogElement();
  return { ref, seen };
}

const user = (): ReturnType<typeof userEvent.setup> => userEvent.setup();
const error = (): string => document.querySelector('cck-field-error')?.textContent.trim() ?? '';
const input = (): HTMLInputElement => screen.getByLabelText<HTMLInputElement>(/Name/);
/** A Promise the test settles itself. */
function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void; reject: (reason: unknown) => void } {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}

describe('the confirm press of a Prompt', () => {
  it('row 1: a value that passes closes the dialog with it', async () => {
    const validate = vi.fn(() => null);
    const { ref, seen } = await open({ type: 'input', label: 'Name', defaultValue: 'x', validate });
    await user().click(part('confirm'));
    await waitFor(() => {
      expect(ref.getState()).toBe('closed');
    });
    expect(seen).toEqual(['x']);
    expect(validate).toHaveBeenCalledWith('x');
  });

  it('row 2: required and empty keeps the dialog open, shows labels.required and focuses the control', async () => {
    const validate = vi.fn(() => null);
    const { ref, seen } = await open({ type: 'input', label: 'Name', required: true, validate });
    await user().click(part('confirm'));
    await waitFor(() => {
      expect(error()).toBe('This field is required.');
    });
    expect(ref.getState()).toBe('open');
    expect(seen).toEqual([]);
    expect(validate).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input());
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(input().getAttribute('aria-describedby')).toContain(must(document.querySelector('cck-field-error')).id);
  });

  it.each(['input', 'textarea', 'select', 'autocomplete', 'radio', 'checkbox', 'checkbox-group'] as const)(
    'a required %s opens without an error state and has it after a failed confirm',
    async (type) => {
      const options = [{ value: 'a', label: 'Admin' }];
      await open({ type, label: 'Name', required: true, options } as MessageDialogField<unknown>);
      const dialog = must(document.querySelector('dialog'));
      // A required empty group and its field have `data-invalid` from the start; the error shows with these.
      expect(
        dialog.querySelector('[aria-invalid="true"], [data-submitted], .cck-radio-group[data-invalid]'),
      ).toBeNull();
      await user().click(part('confirm'));
      await waitFor(() => {
        expect(error()).toBe('This field is required.');
      });
      expect(dialog.querySelector('.cck-form-field[data-invalid][data-submitted]')).not.toBeNull();
      if (type !== 'checkbox-group') expect(dialog.querySelector('[aria-invalid="true"]')).not.toBeNull();
    },
  );

  it.each(['dialog', false, 'first-heading', '[data-none]'] as const)(
    'a required radio field shows no error with autoFocus %s',
    async (autoFocus) => {
      const host = await setup();
      const field = {
        type: 'radio',
        label: 'Name',
        required: true,
        options: [{ value: 'a', label: 'Admin' }],
      } as const;
      host.dialogs.prompt({ title: 'Ask', field, autoFocus });
      const dialog = await dialogElement();
      expect(document.activeElement?.localName).toBe(
        autoFocus === '[data-none]' ? 'input' : autoFocus === 'first-heading' ? 'h2' : 'dialog',
      );
      expect(dialog.querySelector('[data-touched], [aria-invalid="true"], [inert]')).toBeNull();
    },
  );

  it('row 3 and 9: a text from validate is the error, and typing clears it', async () => {
    const { ref } = await open({
      type: 'input',
      label: 'Name',
      defaultValue: 'Inbox',
      validate: (value) => (value === 'Inbox' ? 'This name is taken.' : null),
    });
    await user().click(part('confirm'));
    await waitFor(() => {
      expect(error()).toBe('This name is taken.');
    });
    expect(ref.getState()).toBe('open');
    expect(document.activeElement).toBe(input());
    await user().type(input(), '2');
    await waitFor(() => {
      expect(error()).toBe('');
    });
    await user().click(part('confirm'));
    await waitFor(() => {
      expect(ref.getState()).toBe('closed');
    });
  });

  describe('a validate Promise', () => {
    it('rows 4 and 5: pending, a second press does nothing, a verdict of nothing closes with the value', async () => {
      const gate = deferred<string | null>();
      const validate = vi.fn(() => gate.promise);
      const { ref, seen } = await open({ type: 'input', label: 'Name', defaultValue: 'x', validate });
      await user().click(part('confirm'));
      await user().click(part('confirm'));
      const confirm = part('confirm');
      expect(confirm.hasAttribute('data-pending')).toBe(true);
      expect(confirm.getAttribute('aria-busy')).toBe('true');
      expect(confirm.getAttribute('aria-disabled')).toBe('true');
      expect(confirm.hasAttribute('disabled')).toBe(false);
      expect(validate).toHaveBeenCalledTimes(1);
      gate.resolve(null);
      await waitFor(() => {
        expect(ref.getState()).toBe('closed');
      });
      expect(seen).toEqual(['x']);
    });

    it('row 6: a verdict with a text ends pending and shows the error', async () => {
      const gate = deferred<string | null>();
      const { ref } = await open({ type: 'input', label: 'Name', defaultValue: 'x', validate: () => gate.promise });
      await user().click(part('confirm'));
      gate.resolve('Taken.');
      await waitFor(() => {
        expect(error()).toBe('Taken.');
      });
      expect(part('confirm').hasAttribute('data-pending')).toBe(false);
      expect(part('confirm').hasAttribute('aria-busy')).toBe(false);
      expect(ref.getState()).toBe('open');
      expect(document.activeElement).toBe(input());
    });

    it('row 7: a verdict is ignored when the value changed meanwhile', async () => {
      const first = deferred<string | null>();
      const { ref, seen } = await open({
        type: 'input',
        label: 'Name',
        defaultValue: 'x',
        validate: () => first.promise,
      });
      await user().click(part('confirm'));
      await user().type(input(), 'y');
      first.resolve('Taken.');
      await waitFor(() => {
        expect(part('confirm').hasAttribute('data-pending')).toBe(false);
      });
      expect(error()).toBe('');
      expect(ref.getState()).toBe('open');
      expect(seen).toEqual([]);
    });

    it('row 7: a verdict is ignored when the dialog was cancelled meanwhile', async () => {
      const gate = deferred<string | null>();
      const { ref, seen } = await open({
        type: 'input',
        label: 'Name',
        defaultValue: 'z',
        validate: () => gate.promise,
      });
      await user().click(part('confirm'));
      await user().click(part('cancel'));
      await waitFor(() => {
        expect(ref.getState()).toBe('closed');
      });
      gate.resolve(null);
      // The dialog's own `then` was registered first, so it has run once this one has.
      await gate.promise;
      expect(seen).toEqual([undefined]);
    });

    it('row 8: a rejection ends pending, keeps the dialog open and is not swallowed', async () => {
      const unhandled: unknown[] = [];
      const listener = (reason: unknown): void => {
        unhandled.push(reason);
      };
      process.on('unhandledRejection', listener);
      const gate = deferred<string | null>();
      const { ref } = await open({ type: 'input', label: 'Name', defaultValue: 'x', validate: () => gate.promise });
      await user().click(part('confirm'));
      const failure = new Error('network');
      gate.reject(failure);
      await waitFor(() => {
        expect(part('confirm').hasAttribute('data-pending')).toBe(false);
      });
      // Node reports an unhandled rejection once its microtasks have run.
      await vi.waitFor(() => {
        expect(unhandled).toContain(failure);
      });
      process.off('unhandledRejection', listener);
      expect(ref.getState()).toBe('open');
      expect(error()).toBe('');
    });

    it('Escape and Cancel still cancel while pending', async () => {
      const gate = deferred<string | null>();
      const { ref, seen } = await open({
        type: 'input',
        label: 'Name',
        defaultValue: 'x',
        validate: () => gate.promise,
      });
      await user().click(part('confirm'));
      await user().keyboard('{Escape}');
      await waitFor(() => {
        expect(ref.getState()).toBe('closed');
      });
      expect(seen).toEqual([undefined]);
    });
  });
});

describe('keys in the field', () => {
  it('Enter in an input is the confirm press', async () => {
    const { ref, seen } = await open({ type: 'input', label: 'Name', defaultValue: 'x' });
    input().focus();
    await user().keyboard('{Enter}');
    await waitFor(() => {
      expect(ref.getState()).toBe('closed');
    });
    expect(seen).toEqual(['x']);
  });

  it('Enter in a textarea adds a line and keeps the dialog open', async () => {
    const { ref } = await open({ type: 'textarea', label: 'Name' });
    const area = screen.getByLabelText<HTMLTextAreaElement>(/Name/);
    await user().type(area, 'a{Enter}b');
    expect(area.value).toBe('a\nb');
    expect(ref.getState()).toBe('open');
  });

  it('Escape with the Select list open closes only the list; the next Escape cancels', async () => {
    const { ref, seen } = await open({
      type: 'select',
      label: 'Role',
      options: [{ value: 'a', label: 'Admin' }],
    });
    await user().click(screen.getByRole('combobox'));
    await screen.findByRole('listbox');
    await user().keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeNull();
    });
    expect(ref.getState()).toBe('open');
    expect(seen).toEqual([]);
    await user().keyboard('{Escape}');
    await waitFor(() => {
      expect(ref.getState()).toBe('closed');
    });
    expect(seen).toEqual([undefined]);
    expect(maybePart('field')).toBeNull();
  });
});
