import { Component, type ApplicationRef } from '@angular/core';
import { screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MessageDialogField } from '../index';
import { CckMessageDialogField } from '../message-dialog-field';
import { dialogElement, part, setup, type AnyRef } from './fixtures';
import { stubOverlayApis } from './overlay-stubs';
import { bootstrapOnClient, renderOnServer } from './server-fixtures';

beforeEach(() => {
  stubOverlayApis();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

type PromptField = MessageDialogField<unknown>;

const ada = { id: 1 };
const grace = { id: 2 };
const people = [
  { value: ada, label: 'Ada' },
  { value: grace, label: 'Grace' },
  { value: { id: 3 }, label: 'Linus', disabled: true },
];
const confirm = (): Promise<void> => userEvent.click(part('confirm'));
const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox', { hidden: true });
const option = (name: string): HTMLElement => screen.getByRole('option', { name });
const removeButtons = (name: string): HTMLElement[] => screen.queryAllByRole('button', { name: `Remove ${name}` });
const removeButton = (name: string): HTMLElement => removeButtons(name)[0];
/** The texts of the chips, in the order of the page. */
const chips = (): string[] =>
  [...document.querySelectorAll('.cck-chip-list .cck-chip')].map((chip) => chip.textContent.trim());

interface Answer {
  readonly ref: AnyRef;
  readonly seen: unknown[];
}

async function open(extra: Partial<PromptField>): Promise<Answer> {
  const host = await setup();
  const field = { type: 'autocomplete', label: 'People', options: people, multiple: true, ...extra } as PromptField;
  const ref = host.dialogs.prompt({ title: 'Ask', field });
  const seen: unknown[] = [];
  ref.afterClosed().subscribe((value) => seen.push(value));
  await dialogElement();
  return { ref, seen };
}
async function answered({ seen }: Answer): Promise<unknown[]> {
  await waitFor(() => {
    expect(seen).toHaveLength(1);
  });
  return seen[0] as unknown[];
}

@Component({
  selector: 'app-root',
  imports: [CckMessageDialogField],
  template: `<form cckMessageDialogField [field]="field" [value]="value"></form>`,
})
class Root {
  protected readonly field = { type: 'autocomplete', label: 'People', options: people, multiple: true } as const;
  protected readonly value = [ada, 'Zoe'];
}

describe('The Autocomplete field of a Prompt with multiple', () => {
  it('shows a chosen option as a chip, and a second choice removes it', async () => {
    const answer = await open({});
    await userEvent.click(input());
    await userEvent.click(option('Grace'));
    await userEvent.click(option('Ada'));
    expect(chips()).toEqual(['Grace', 'Ada']);
    expect(option('Ada').getAttribute('aria-selected')).toBe('true');
    await userEvent.click(option('Grace'));
    expect(chips()).toEqual(['Ada']);
    await confirm();
    const value = await answered(answer);
    expect(value).toHaveLength(1);
    expect(value[0]).toBe(ada);
  });

  it('removes the value of the chip, by its button and by key, and keeps the others in order', async () => {
    const answer = await open({ defaultValue: [ada, 'Zoe', grace, 'Kim'] });
    await userEvent.click(removeButton('Zoe'));
    expect(chips()).toEqual(['Ada', 'Grace', 'Kim']);
    expect(document.activeElement).toBe(input());
    await userEvent.keyboard('{Backspace}{Backspace}');
    expect(chips()).toEqual(['Ada', 'Grace']);
    await confirm();
    const value = await answered(answer);
    expect(value).toHaveLength(2);
    expect(value[0]).toBe(ada);
    expect(value[1]).toBe(grace);
  });

  it('shows a typed text as a chip after Enter, and the next Enter confirms', async () => {
    const answer = await open({});
    await userEvent.type(input(), 'Zoe{Enter}');
    expect(chips()).toEqual(['Zoe']);
    expect(input().value).toBe('');
    expect(answer.ref.getState()).toBe('open');
    expect(answer.seen).toEqual([]);
    await userEvent.keyboard('{Enter}');
    expect(await answered(answer)).toEqual(['Zoe']);
  });

  it('closes only the open list with Escape, then the dialog', async () => {
    const answer = await open({ defaultValue: [ada] });
    await userEvent.click(input());
    await screen.findByRole('listbox');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeNull();
    });
    expect(answer.ref.getState()).toBe('open');
    expect(chips()).toEqual(['Ada']);
    await userEvent.keyboard('{Escape}');
    expect(await answered(answer)).toBeUndefined();
  });

  it('stays open with the message of an empty required list, which the text box carries', async () => {
    const answer = await open({ required: true, defaultValue: [ada] });
    const box = screen.getByRole('combobox', { name: 'People' });
    expect(box.getAttribute('aria-required')).toBe('true');
    expect(box.hasAttribute('aria-invalid')).toBe(false);
    await userEvent.click(removeButton('Ada'));
    expect(chips()).toEqual([]);
    await confirm();
    const message = screen.getByText('This field is required.');
    expect(answer.ref.getState()).toBe('open');
    await waitFor(() => {
      expect(box.getAttribute('aria-invalid')).toBe('true');
      expect(box.getAttribute('aria-describedby')?.split(' ')).toContain(message.id);
    });
    expect(document.activeElement).toBe(box);
    await userEvent.type(box, 'Zoe{Enter}');
    expect(screen.queryByText('This field is required.')).toBeNull();
    expect(box.hasAttribute('aria-invalid')).toBe(false);
    await confirm();
    expect(await answered(answer)).toEqual(['Zoe']);
  });

  it('takes the text that is still in the box on Confirm, and validate gets it', async () => {
    const validate = vi.fn((value: unknown) => ((value as unknown[]).length < 3 ? 'Three, please.' : null));
    const answer = await open({ defaultValue: [ada], validate: validate as never });
    await userEvent.type(input(), ' Zoe ');
    await confirm();
    await screen.findByText('Three, please.');
    expect(validate.mock.calls[0]?.[0]).toEqual([ada, 'Zoe']);
    expect(chips()).toEqual(['Ada', 'Zoe']);
    await userEvent.keyboard('{Enter}');
    expect(chips()).toEqual(['Ada', 'Zoe']);
    await userEvent.type(input(), 'grace');
    await confirm();
    const value = await answered(answer);
    expect(value).toHaveLength(3);
    expect(value[2]).toBe(grace);
  });

  it('gives the option that a typed text names, once', async () => {
    const answer = await open({});
    await userEvent.type(input(), 'ada{Enter}');
    expect(chips()).toEqual(['Ada']);
    await userEvent.type(input(), 'ADA{Enter}');
    expect(chips()).toEqual(['Ada']);
    expect(removeButtons('Ada')).toHaveLength(1);
    await userEvent.type(input(), 'Zoe{Enter}');
    expect(chips()).toEqual(['Ada', 'Zoe']);
    await confirm();
    const value = await answered(answer);
    expect(value).toHaveLength(2);
    expect(value[0]).toBe(ada);
  });

  it('adds no disabled option by choice; its typed label is a text', async () => {
    const answer = await open({});
    await userEvent.click(input());
    await userEvent.click(option('Linus'));
    expect(chips()).toEqual([]);
    await userEvent.type(input(), 'linus{Enter}');
    expect(chips()).toEqual(['linus']);
    await confirm();
    expect(await answered(answer)).toEqual(['linus']);
  });

  it('keeps two options with one label apart', async () => {
    const first = { id: 'a' };
    const second = { id: 'b' };
    const options = [
      { value: first, label: 'Sam' },
      { value: second, label: 'Sam' },
    ];
    const answer = await open({ options });
    await userEvent.click(input());
    for (const sam of screen.getAllByRole('option', { name: 'Sam' })) await userEvent.click(sam);
    expect(chips()).toEqual(['Sam', 'Sam']);
    await userEvent.click(removeButton('Sam'));
    expect(chips()).toEqual(['Sam']);
    await confirm();
    const value = await answered(answer);
    expect(value).toHaveLength(1);
    expect(value[0]).toBe(second);
  });

  it('compares objects by identity, and takes options with one value as one choice', async () => {
    const copy = { id: 1, toString: () => 'Copy' };
    const answer = await open({ options: [...people, { value: ada, label: 'Countess' }], defaultValue: [copy] });
    expect(chips()).toEqual(['Copy']);
    await userEvent.click(input());
    expect(option('Ada').getAttribute('aria-selected')).toBe('false');
    await userEvent.click(option('Countess'));
    expect(chips()).toEqual(['Copy', 'Ada']);
    expect(option('Ada').getAttribute('aria-selected')).toBe('true');
    await confirm();
    const value = await answered(answer);
    expect(value).toHaveLength(2);
    expect(value[0]).toBe(copy);
    expect(value[1]).toBe(ada);
  });

  it('hydrates without a warning', async () => {
    const html = await renderOnServer(Root);
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    expect(chips()).toEqual(['Ada', 'Zoe']);
    const problems: unknown[][] = [];
    vi.spyOn(console, 'error').mockImplementation((...args) => problems.push(args));
    vi.spyOn(console, 'warn').mockImplementation((...args) => problems.push(args));
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const app: ApplicationRef = await bootstrapOnClient(true, Root);
    await app.whenStable();
    expect(chips()).toEqual(['Ada', 'Zoe']);
    expect(problems).toEqual([]);
    app.destroy();
  });
});
