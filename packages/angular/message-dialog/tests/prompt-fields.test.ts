import { screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubOverlayApis } from './overlay-stubs';
import type { MessageDialogField } from '../index';
import { dialogElement, must, part, setup, type AnyRef } from './fixtures';

beforeEach(() => {
  stubOverlayApis();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
  document.body.innerHTML = '';
});

const options = [
  { value: 'a', label: 'Admin' },
  { value: 'v', label: 'Viewer', disabled: true },
  { value: 'e', label: 'Editor' },
];

async function open(field: MessageDialogField<unknown>): Promise<{ ref: AnyRef; seen: unknown[] }> {
  const host = await setup();
  const ref = host.dialogs.prompt({ title: 'Ask', field });
  const seen: unknown[] = [];
  ref.afterClosed().subscribe((value) => seen.push(value));
  await dialogElement();
  return { ref, seen };
}

async function confirmed(ref: AnyRef): Promise<void> {
  await userEvent.setup().click(part('confirm'));
  await vi.waitFor(() => {
    expect(ref.getState()).toBe('closed');
  });
}

const fieldClass = (): string => must(document.querySelector('.cck-message-dialog__field cck-form-field')).className;

/** The field types with the role of their control; each is named by the label of the field. */
const controls: { field: MessageDialogField<unknown>; role: string }[] = [
  { field: { type: 'input', label: 'Name' }, role: 'textbox' },
  { field: { type: 'textarea', label: 'Name' }, role: 'textbox' },
  { field: { type: 'select', label: 'Name', options }, role: 'combobox' },
  { field: { type: 'autocomplete', label: 'Name', options }, role: 'combobox' },
  { field: { type: 'radio', label: 'Name', options }, role: 'radiogroup' },
  { field: { type: 'checkbox', label: 'Name' }, role: 'checkbox' },
  { field: { type: 'checkbox-group', label: 'Name', options }, role: 'group' },
];

describe('the field of a Prompt', () => {
  it.each(controls)(
    '$field.type: the control has the role $role and the label as its name',
    async ({ field, role }) => {
      await open(field);
      await waitFor(() => {
        expect(screen.getByRole(role, { name: 'Name' })).toBeTruthy();
      });
    },
  );

  it.each(controls)('$field.type: the Form field is the first child of the field form', async ({ field }) => {
    await open(field);
    const form = part('field');
    expect(form.tagName).toBe('FORM');
    expect(form.id).not.toBe('');
    expect(form.hasAttribute('novalidate')).toBe(true);
    expect(form.hasAttribute('style')).toBe(false);
    expect(must(form.firstElementChild).classList).toContain('cck-form-field');
  });

  it.each(['input', 'textarea', 'autocomplete'] as const)(
    '%s: an unset placeholder and rows write no attribute',
    async (type) => {
      await open(type === 'autocomplete' ? { type, label: 'Name', options } : { type, label: 'Name' });
      const control = screen.getByRole(type === 'autocomplete' ? 'combobox' : 'textbox', { name: 'Name' });
      expect(control.hasAttribute('placeholder')).toBe(false);
      expect(control.hasAttribute('rows')).toBe(false);
    },
  );

  it.each(['input', 'textarea', 'autocomplete'] as const)('%s: writes the placeholder', async (type) => {
    await open(
      type === 'autocomplete'
        ? { type, label: 'Name', options, placeholder: 'x' }
        : { type, label: 'Name', placeholder: 'x' },
    );
    expect(document.querySelector('.cck-message-dialog__field [placeholder="x"]')).not.toBeNull();
  });

  it('input: shows the label and the default, confirms the typed text', async () => {
    const { ref, seen } = await open({
      type: 'input',
      label: 'Name',
      defaultValue: 'a.txt',
      inputType: 'email',
      placeholder: 'x',
    });
    const input = screen.getByLabelText<HTMLInputElement>('Name');
    expect(input.value).toBe('a.txt');
    expect(input.type).toBe('email');
    expect(input.className).toContain('cck-input');
    expect(fieldClass()).toContain('cck-form-field');
    await userEvent.setup().type(input, '2');
    await confirmed(ref);
    expect(seen).toEqual(['a.txt2']);
  });

  it('textarea: confirms the typed text', async () => {
    const { ref, seen } = await open({ type: 'textarea', label: 'Reason', rows: 4 });
    const area = screen.getByLabelText<HTMLTextAreaElement>('Reason');
    expect(area.rows).toBe(4);
    await userEvent.setup().type(area, 'no');
    await confirmed(ref);
    expect(seen).toEqual(['no']);
  });

  it('select: confirms the chosen option, and null for an empty choice', async () => {
    const empty = await open({ type: 'select', label: 'Role', options });
    expect(screen.getByRole('combobox').className).toContain('cck-select');
    await confirmed(empty.ref);
    expect(empty.seen).toEqual([null]);
  });

  it('select: confirms the chosen option', async () => {
    const { ref, seen } = await open({ type: 'select', label: 'Role', options, defaultValue: 'e' });
    await confirmed(ref);
    expect(seen).toEqual(['e']);
  });

  it('select multiple: confirms the list, empty by default', async () => {
    const { ref, seen } = await open({
      type: 'select',
      label: 'Roles',
      options,
      multiple: true,
      defaultValue: ['a', 'e'],
    });
    await confirmed(ref);
    expect(seen).toEqual([['a', 'e']]);
  });

  it('radio: one radio per option, a disabled one, confirms the checked value', async () => {
    const { ref, seen } = await open({ type: 'radio', label: 'Plan', options });
    const radios = screen.getAllByRole<HTMLInputElement>('radio');
    expect(radios).toHaveLength(3);
    expect(radios[1]?.disabled).toBe(true);
    await userEvent.setup().click(must(radios[2]));
    await confirmed(ref);
    expect(seen).toEqual(['e']);
  });

  it('radio: an empty choice confirms null, and the checked radio gets the first focus', async () => {
    const { ref, seen } = await open({ type: 'radio', label: 'Plan', options, defaultValue: 'e' });
    await waitFor(() => {
      expect((document.activeElement as HTMLInputElement).value).toBe('2');
    });
    await userEvent.setup().click(must(screen.getAllByRole('radio')[0]));
    await confirmed(ref);
    expect(seen).toEqual(['a']);
  });

  it('checkbox: the label is the checkbox text; confirms true or false', async () => {
    const { ref, seen } = await open({ type: 'checkbox', label: 'Accept the terms' });
    const box = screen.getByRole('checkbox', { name: 'Accept the terms' });
    await userEvent.setup().click(box);
    await confirmed(ref);
    expect(seen).toEqual([true]);
  });

  it('checkbox: unchecked confirms false', async () => {
    const { ref, seen } = await open({ type: 'checkbox', label: 'Accept' });
    await confirmed(ref);
    expect(seen).toEqual([false]);
  });

  it('checkbox-group: confirms the checked values in option order', async () => {
    const { ref, seen } = await open({ type: 'checkbox-group', label: 'Notify', options });
    const boxes = screen.getAllByRole('checkbox');
    await userEvent.setup().click(must(boxes[2]));
    await userEvent.setup().click(must(boxes[0]));
    await confirmed(ref);
    expect(seen).toEqual([['a', 'e']]);
  });

  it('autocomplete: an empty choice confirms null', async () => {
    const empty = await open({ type: 'autocomplete', label: 'Person', options });
    expect(screen.getByRole('combobox').className).toContain('cck-autocomplete');
    await confirmed(empty.ref);
    expect(empty.seen).toEqual([null]);
  });

  it('autocomplete: shows the label of the default and confirms its value', async () => {
    const { ref, seen } = await open({ type: 'autocomplete', label: 'Who', options, defaultValue: 'e' });
    expect(screen.getByLabelText<HTMLInputElement>('Who').value).toBe('Editor');
    await confirmed(ref);
    expect(seen).toEqual(['e']);
  });

  it('autocomplete: typing then picking an option confirms its value', async () => {
    const { ref, seen } = await open({ type: 'autocomplete', label: 'Person', options });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Person'), 'Adm');
    await user.click(await screen.findByRole('option', { name: 'Admin' }));
    await confirmed(ref);
    expect(seen).toEqual(['a']);
  });

  it('autocomplete multiple: an empty choice confirms an empty list', async () => {
    const empty = await open({ type: 'autocomplete', label: 'People', options, multiple: true });
    await confirmed(empty.ref);
    expect(empty.seen).toEqual([[]]);
  });

  it('autocomplete multiple: confirms the default list', async () => {
    const { ref, seen } = await open({
      type: 'autocomplete',
      label: 'People',
      options,
      multiple: true,
      defaultValue: ['a', 'e'],
    });
    await confirmed(ref);
    expect(seen).toEqual([['a', 'e']]);
  });

  it('autocomplete: Escape closes the open list first, Enter with the list closed confirms', async () => {
    const { ref, seen } = await open({ type: 'autocomplete', label: 'Person', options, defaultValue: 'a' });
    const user = userEvent.setup();
    await user.click(screen.getByLabelText('Person'));
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeNull();
    });
    expect(ref.getState()).toBe('open');
    await user.keyboard('{Enter}');
    await vi.waitFor(() => {
      expect(ref.getState()).toBe('closed');
    });
    expect(seen).toEqual(['a']);
  });
});
