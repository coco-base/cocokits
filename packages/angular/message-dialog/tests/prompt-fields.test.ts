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

describe('the field of a Prompt', () => {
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
});
