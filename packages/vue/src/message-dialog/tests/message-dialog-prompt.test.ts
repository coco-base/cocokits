// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor, within } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PromptDialogOptions } from '../index';
import { api, flush, mountProvider, must, openDialog, stubTopLayer, track } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

const roles = [
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor', disabled: true },
  { value: 'viewer', label: 'Viewer' },
];

const confirm = (): Promise<void> => userEvent.click(must('confirm'));
const prompt = (field: PromptDialogOptions['field']): Promise<unknown> => api().prompt({ title: 'Ask', field });

describe('The field of a Prompt', () => {
  it('renders the shipped controls in a Form field with their label, and confirms with the value', async () => {
    mountProvider();
    const results: unknown[] = [];
    const run = async (field: PromptDialogOptions['field'], act: () => void | Promise<void>): Promise<void> => {
      const count = results.length;
      void prompt(field).then((result) => results.push(result));
      await screen.findByRole('dialog', { name: 'Ask' });
      await act();
      await confirm();
      await waitFor(() => {
        expect(openDialog()).toBeNull();
      });
      await waitFor(() => {
        expect(results.length).toBe(count + 1);
      });
    };

    await run(
      { type: 'input', label: 'Name', defaultValue: 'Ada', inputType: 'email', placeholder: 'you' },
      async () => {
        const input = screen.getByRole('textbox', { name: 'Name' });
        expect(input.classList.contains('cck-input')).toBe(true);
        expect((input as HTMLInputElement).value).toBe('Ada');
        expect(input.getAttribute('type')).toBe('email');
        expect(input.getAttribute('placeholder')).toBe('you');
        expect(input.closest('.cck-form-field')).not.toBeNull();
        await userEvent.type(input, '!');
      },
    );
    await run({ type: 'textarea', label: 'Reason', rows: 5 }, async () => {
      const area = screen.getByRole('textbox', { name: 'Reason' });
      expect(area.classList.contains('cck-textarea')).toBe(true);
      expect(area.getAttribute('rows')).toBe('5');
      await userEvent.type(area, 'no');
    });
    await run({ type: 'checkbox', label: 'I agree' }, async () => {
      const box = screen.getByRole('checkbox', { name: 'I agree' });
      expect(box.classList.contains('cck-checkbox__input')).toBe(true);
      await userEvent.click(box);
    });
    await run({ type: 'radio', label: 'Role', options: roles }, async () => {
      expect(screen.getByRole('radiogroup', { name: 'Role' }).classList.contains('cck-radio-group')).toBe(true);
      expect(screen.getByRole('radio', { name: 'Editor' }).hasAttribute('disabled')).toBe(true);
      await userEvent.click(screen.getByRole('radio', { name: 'Viewer' }));
    });
    await run({ type: 'checkbox-group', label: 'Notify', options: roles }, async () => {
      expect(screen.getByRole('group', { name: 'Notify' }).classList.contains('cck-checkbox-group')).toBe(true);
      await userEvent.click(screen.getByRole('checkbox', { name: 'Viewer' }));
      await userEvent.click(screen.getByRole('checkbox', { name: 'Admin' }));
    });
    await run({ type: 'select', label: 'Role', options: roles, defaultValue: 'viewer' }, () => {
      const trigger = screen.getByRole('combobox', { name: 'Role' });
      expect(trigger.classList.contains('cck-select__trigger')).toBe(true);
    });
    await run({ type: 'select', label: 'Role', options: roles, multiple: true, defaultValue: ['admin'] }, () => {
      const trigger = screen.getByRole('combobox', { name: 'Role' });
      expect(trigger.classList.contains('cck-select__trigger')).toBe(true);
    });
    expect(results).toEqual(['Ada!', 'no', true, 'viewer', ['admin', 'viewer'], 'viewer', ['admin']]);
  });

  it('leaves the rows of a textarea to the element when the field sets none', async () => {
    mountProvider();
    void prompt({ type: 'textarea', label: 'Reason' });
    await screen.findByRole('dialog', { name: 'Ask' });
    expect(screen.getByRole('textbox', { name: 'Reason' }).hasAttribute('rows')).toBe(false);
  });

  it('renders no description for an empty text', async () => {
    mountProvider();
    void api().prompt({ title: 'Ask', description: '', field: { type: 'input', label: 'Name' } });
    const dialog = await screen.findByRole('dialog', { name: 'Ask' });
    expect(dialog.querySelector('.cck-dialog__description')).toBeNull();
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
  });

  it('confirms an empty single choice as null, never as a cancel', async () => {
    mountProvider();
    const answer = track(prompt({ type: 'radio', label: 'Role', options: roles }));
    await screen.findByRole('dialog', { name: 'Ask' });
    await confirm();
    await waitFor(() => {
      expect(answer.settled()).toBe(true);
    });
    expect(answer.value()).toBeNull();
  });

  it('picks an option from the Select list', async () => {
    mountProvider();
    const answer = track(prompt({ type: 'select', label: 'Role', options: roles }));
    await screen.findByRole('dialog', { name: 'Ask' });
    await userEvent.click(screen.getByRole('combobox', { name: 'Role' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Viewer' }));
    await confirm();
    await waitFor(() => {
      expect(answer.settled()).toBe(true);
    });
    expect(answer.value()).toBe('viewer');
  });

  it('closes only the Select list with Escape while it is open, then answers undefined', async () => {
    mountProvider();
    const answer = track(prompt({ type: 'select', label: 'Role', options: roles }));
    const dialog = await screen.findByRole<HTMLDialogElement>('dialog', { name: 'Ask' });
    await userEvent.click(screen.getByRole('combobox', { name: 'Role' }));
    await screen.findByRole('listbox');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeNull();
    });
    expect(dialog.open).toBe(true);
    expect(answer.settled()).toBe(false);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(answer.settled()).toBe(true);
    });
    expect(answer.value()).toBeUndefined();
  });

  it('autocomplete: empty is null, a default shows its label, picking confirms the value', async () => {
    mountProvider();
    const empty = track(prompt({ type: 'autocomplete', label: 'Person', options: roles }));
    await screen.findByRole('dialog', { name: 'Ask' });
    expect(screen.getByRole('combobox', { name: 'Person' }).classList.contains('cck-autocomplete__input')).toBe(true);
    await confirm();
    await waitFor(() => {
      expect(empty.settled()).toBe(true);
    });
    expect(empty.value()).toBeNull();

    const preset = track(prompt({ type: 'autocomplete', label: 'Who', options: roles, defaultValue: 'viewer' }));
    await screen.findByRole('dialog', { name: 'Ask' });
    expect(screen.getByRole<HTMLInputElement>('combobox', { name: 'Who' }).value).toBe('Viewer');
    await confirm();
    await waitFor(() => {
      expect(preset.settled()).toBe(true);
    });
    expect(preset.value()).toBe('viewer');

    const picked = track(prompt({ type: 'autocomplete', label: 'Person', options: roles }));
    await screen.findByRole('dialog', { name: 'Ask' });
    await userEvent.type(screen.getByRole('combobox', { name: 'Person' }), 'Adm');
    await userEvent.click(await screen.findByRole('option', { name: 'Admin' }));
    await confirm();
    await waitFor(() => {
      expect(picked.settled()).toBe(true);
    });
    expect(picked.value()).toBe('admin');
  });

  it('autocomplete multiple: empty is a list, the default list is confirmed', async () => {
    mountProvider();
    const empty = track(prompt({ type: 'autocomplete', label: 'People', options: roles, multiple: true }));
    await screen.findByRole('dialog', { name: 'Ask' });
    await confirm();
    await waitFor(() => {
      expect(empty.settled()).toBe(true);
    });
    expect(empty.value()).toEqual([]);

    const preset = track(
      prompt({
        type: 'autocomplete',
        label: 'People',
        options: roles,
        multiple: true,
        defaultValue: ['admin', 'viewer'],
      }),
    );
    await screen.findByRole('dialog', { name: 'Ask' });
    await confirm();
    await waitFor(() => {
      expect(preset.settled()).toBe(true);
    });
    expect(preset.value()).toEqual(['admin', 'viewer']);
  });

  it('autocomplete: Escape closes only the list, then Enter with it closed confirms', async () => {
    mountProvider();
    const answer = track(prompt({ type: 'autocomplete', label: 'Person', options: roles, defaultValue: 'admin' }));
    const dialog = await screen.findByRole<HTMLDialogElement>('dialog', { name: 'Ask' });
    await userEvent.click(screen.getByRole('combobox', { name: 'Person' }));
    await screen.findByRole('listbox');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeNull();
    });
    expect(dialog.open).toBe(true);
    expect(answer.settled()).toBe(false);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(answer.settled()).toBe(true);
    });
    expect(answer.value()).toBe('admin');
  });

  it('confirms with Enter in an input and adds a line with Enter in a textarea', async () => {
    mountProvider();
    const answer = track(prompt({ type: 'input', label: 'Name' }));
    await screen.findByRole('dialog', { name: 'Ask' });
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Ada{Enter}');
    await waitFor(() => {
      expect(answer.settled()).toBe(true);
    });
    expect(answer.value()).toBe('Ada');

    const second = track(prompt({ type: 'textarea', label: 'Reason' }));
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Reason' })).toBeTruthy();
    });
    const area = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Reason' });
    await userEvent.type(area, 'a{Enter}b');
    expect(area.value).toBe('a\nb');
    expect(openDialog()?.open).toBe(true);
    expect(second.settled()).toBe(false);
  });
});

describe('The confirm press of a Prompt', () => {
  const error = (): string | null => {
    const found = document.querySelector('.cck-field-error');
    return found?.textContent === '' ? null : (found?.textContent.trim() ?? null);
  };
  const control = (): HTMLElement => screen.getByRole('textbox', { name: /Name/ });

  it('row 2: an empty required value stays open with the required text and focus on the control', async () => {
    const validate = vi.fn(() => null);
    mountProvider();
    const answer = track(prompt({ type: 'input', label: 'Name', required: true, validate }));
    await screen.findByRole('dialog', { name: 'Ask' });
    await confirm();
    await waitFor(() => {
      expect(error()).toBe('This field is required.');
    });
    expect(validate).not.toHaveBeenCalled();
    expect(openDialog()?.open).toBe(true);
    expect(answer.settled()).toBe(false);
    expect(document.activeElement).toBe(control());
    expect(control().getAttribute('aria-invalid')).toBe('true');
    expect(control().getAttribute('aria-describedby')).toContain(document.querySelector('.cck-field-error')?.id);
    // row 9: a change removes the error
    await userEvent.type(control(), 'A');
    await waitFor(() => {
      expect(error()).toBeNull();
    });
  });

  it.each(['input', 'textarea', 'select', 'autocomplete', 'radio', 'checkbox', 'checkbox-group'] as const)(
    'a required %s opens without an error state and has it after a failed confirm',
    async (type) => {
      mountProvider();
      void prompt({ type, label: 'Name', required: true, options: roles } as PromptDialogOptions['field']);
      const dialog = await screen.findByRole('dialog', { name: 'Ask' });
      // A required empty group and its field have `data-invalid` from the start; the error shows with these.
      expect(
        dialog.querySelector('[aria-invalid="true"], [data-submitted], .cck-radio-group[data-invalid]'),
      ).toBeNull();
      await confirm();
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
      mountProvider();
      const field = { type: 'radio', label: 'Name', required: true, options: roles } as const;
      void api().prompt({ title: 'Ask', field, autoFocus });
      const dialog = await screen.findByRole('dialog', { name: 'Ask' });
      expect(document.activeElement?.localName).toBe(
        autoFocus === '[data-none]' ? 'input' : autoFocus === 'first-heading' ? 'h2' : 'dialog',
      );
      expect(dialog.querySelector('[data-touched], [aria-invalid="true"], [inert]')).toBeNull();
    },
  );

  it('row 3: a validate text at once stays open, and a fine value closes (row 1)', async () => {
    mountProvider();
    const answer = track(
      prompt({ type: 'input', label: 'Name', validate: (value) => (value === 'Inbox' ? 'Taken.' : null) }),
    );
    await screen.findByRole('dialog', { name: 'Ask' });
    await userEvent.type(control(), 'Inbox');
    await confirm();
    await waitFor(() => {
      expect(error()).toBe('Taken.');
    });
    expect(document.activeElement).toBe(control());
    await userEvent.type(control(), '2');
    await confirm();
    await waitFor(() => {
      expect(answer.settled()).toBe(true);
    });
    expect(answer.value()).toBe('Inbox2');
  });

  describe('with a validate Promise', () => {
    const deferred = (): {
      promise: Promise<string | null>;
      resolve: (value: string | null) => void;
      reject: (e: unknown) => void;
    } => {
      let resolve!: (value: string | null) => void;
      let reject!: (e: unknown) => void;
      const promise = new Promise<string | null>((ok, no) => {
        resolve = ok;
        reject = no;
      });
      return { promise, resolve, reject };
    };
    const confirmPart = (): HTMLElement => must('confirm');

    async function pending(validate: () => Promise<string | null>): Promise<ReturnType<typeof track>> {
      mountProvider();
      const answer = track(prompt({ type: 'input', label: 'Name', validate }));
      await screen.findByRole('dialog', { name: 'Ask' });
      await userEvent.type(control(), 'x');
      await confirm();
      return answer;
    }

    it('row 4: shows pending, runs validate once for two presses, and keeps the button focusable', async () => {
      const gate = deferred();
      const validate = vi.fn(() => gate.promise);
      await pending(validate);
      expect(confirmPart().hasAttribute('data-pending')).toBe(true);
      expect(confirmPart().getAttribute('aria-busy')).toBe('true');
      expect(confirmPart().getAttribute('aria-disabled')).toBe('true');
      expect(confirmPart().hasAttribute('disabled')).toBe(false);
      await confirm();
      expect(validate).toHaveBeenCalledOnce();
      gate.resolve(null);
    });

    it('row 5: the Promise gives nothing, and the dialog closes with the value', async () => {
      const gate = deferred();
      const answer = await pending(() => gate.promise);
      gate.resolve(null);
      await waitFor(() => {
        expect(answer.settled()).toBe(true);
      });
      expect(answer.value()).toBe('x');
    });

    it('row 6: the Promise gives a text, pending ends and the error shows', async () => {
      const gate = deferred();
      const answer = await pending(() => gate.promise);
      gate.resolve('Nope.');
      await waitFor(() => {
        expect(error()).toBe('Nope.');
      });
      expect(confirmPart().hasAttribute('data-pending')).toBe(false);
      expect(answer.settled()).toBe(false);
      expect(document.activeElement).toBe(control());
    });

    it('row 7: a changed value makes the verdict ignored', async () => {
      const gate = deferred();
      const answer = await pending(() => gate.promise);
      await userEvent.type(control(), 'y');
      gate.resolve('Stale.');
      await flush();
      expect(error()).toBeNull();
      expect(confirmPart().hasAttribute('data-pending')).toBe(false);
      expect(openDialog()?.open).toBe(true);
      expect(answer.settled()).toBe(false);
    });

    it('row 7: Cancel while pending answers undefined and the late verdict does nothing', async () => {
      const gate = deferred();
      const answer = await pending(() => gate.promise);
      await userEvent.click(must('cancel'));
      await waitFor(() => {
        expect(answer.settled()).toBe(true);
      });
      expect(answer.value()).toBeUndefined();
      gate.resolve(null);
      await flush();
      expect(answer.value()).toBeUndefined();
    });

    it('row 8: a rejection is not swallowed, pending ends and the dialog stays open without an error', async () => {
      const gate = deferred();
      const seen: unknown[] = [];
      const listener = (reason: unknown): void => {
        seen.push(reason);
      };
      process.on('unhandledRejection', listener);
      const answer = await pending(() => gate.promise);
      const failure = new Error('network');
      gate.reject(failure);
      // Node reports the rejection once the microtasks are done.
      await waitFor(() => {
        expect(seen).toContain(failure);
      });
      process.off('unhandledRejection', listener);
      expect(confirmPart().hasAttribute('data-pending')).toBe(false);
      expect(error()).toBeNull();
      expect(answer.settled()).toBe(false);
      expect(within(openDialog() as HTMLElement).getByRole('textbox')).toBeTruthy();
    });
  });
});
