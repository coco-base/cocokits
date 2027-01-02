import { fireEvent, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MessageDialogField } from '../index';
import { dialogElement, part, setup, type AnyRef } from './fixtures';
import { stubOverlayApis } from './overlay-stubs';

const scrolled: { readonly element: Element; readonly options: unknown }[] = [];

beforeEach(() => {
  stubOverlayApis();
  scrolled.length = 0;
  Element.prototype.scrollIntoView = function (this: Element, options?: unknown) {
    scrolled.push({ element: this, options });
  };
});
afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

type PromptField = MessageDialogField<unknown>;

const ada = { id: 1 };
const people = [
  { value: ada, label: 'Ada' },
  { value: { id: 2 }, label: 'Grace' },
];
const confirm = (): Promise<void> => userEvent.click(part('confirm'));
const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox', { hidden: true });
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
async function answered(answer: Answer): Promise<unknown> {
  await waitFor(() => {
    expect(answer.seen.length > 0).toBe(true);
  });
  return answer.seen[0];
}

describe('A text in the box of a Prompt with a multiple Autocomplete', () => {
  it('becomes no chip when the focus leaves, so a button does not move under a press', async () => {
    const answer = await open({ defaultValue: [ada] });
    await userEvent.type(input(), 'Zoe');
    const user = userEvent.setup();
    await user.pointer({ keys: '[MouseLeft>]', target: part('confirm') });
    expect(document.activeElement).not.toBe(input());
    expect(chips()).toEqual(['Ada']);
    expect(input().value).toBe('Zoe');
    await user.pointer({ keys: '[/MouseLeft]', target: part('confirm') });
    expect(await answered(answer)).toEqual([ada, 'Zoe']);
  });

  it('counts for required', async () => {
    const answer = await open({ required: true });
    await userEvent.type(input(), 'ada');
    await confirm();
    expect(await answered(answer)).toEqual([ada]);
  });

  it('stays in the box after a refused confirm, and is never taken twice', async () => {
    const validate = vi.fn((value: unknown) => ((value as unknown[]).length < 3 ? 'Three, please.' : null));
    const answer = await open({ defaultValue: [ada], validate: validate as never });
    await userEvent.type(input(), 'Zoe');
    await confirm();
    await screen.findByText('Three, please.');
    expect(input().value).toBe('Zoe');
    expect(chips()).toEqual(['Ada']);
    await confirm();
    expect(validate.mock.calls).toEqual([[[ada, 'Zoe']], [[ada, 'Zoe']]]);
    await userEvent.type(input(), '{Enter}');
    expect(chips()).toEqual(['Ada', 'Zoe']);
    expect(input().value).toBe('');
    await userEvent.type(input(), 'Kim');
    await confirm();
    expect(await answered(answer)).toEqual([ada, 'Zoe', 'Kim']);
  });

  it('is part of the value: an edit takes the error away', async () => {
    await open({ validate: () => 'Not this one.' });
    await userEvent.type(input(), 'Zoe');
    await confirm();
    await screen.findByText('Not this one.');
    await userEvent.type(input(), '{ArrowLeft}');
    expect(screen.queryByText('Not this one.')).not.toBeNull();
    await userEvent.type(input(), 'y');
    expect(screen.queryByText('Not this one.')).toBeNull();
  });

  it('is part of the value: the answer of validate for an older text does not count', async () => {
    let settle: (text: null) => void = () => undefined;
    const validate = (): Promise<null> =>
      new Promise((resolve) => {
        settle = resolve;
      });
    const answer = await open({ validate });
    await userEvent.type(input(), 'Zoe');
    await confirm();
    await userEvent.type(input(), 'y');
    settle(null);
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.querySelector('dialog')?.open).toBe(true);
    await confirm();
    settle(null);
    expect(await answered(answer)).toEqual(['Zoey']);
  });

  it('Enter makes a chip of a checked text: the answer of validate still counts', async () => {
    let settle: (text: null) => void = () => undefined;
    const validate = vi.fn(() => new Promise<null>((resolve) => (settle = resolve)));
    const answer = await open({ defaultValue: [ada], validate });
    await userEvent.type(input(), 'Zoe');
    await confirm();
    await userEvent.type(input(), '{Enter}');
    expect(chips()).toEqual(['Ada', 'Zoe']);
    settle(null);
    expect(await answered(answer)).toEqual([ada, 'Zoe']);
    expect(validate.mock.calls).toEqual([[[ada, 'Zoe']]]);
  });

  it('Enter makes a chip of a checked text: a later change still makes the answer outdated', async () => {
    let settle: (text: null) => void = () => undefined;
    const validate = (): Promise<null> => new Promise((resolve) => (settle = resolve));
    const answer = await open({ defaultValue: [ada], validate });
    await userEvent.type(input(), 'Zoe');
    await confirm();
    await userEvent.type(input(), '{Enter}');
    await userEvent.type(input(), 'K');
    settle(null);
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.querySelector('dialog')?.open).toBe(true);
    await confirm();
    settle(null);
    expect(await answered(answer)).toEqual([ada, 'Zoe', 'K']);
  });

  it('an edit that is taken back: the answer of validate counts, as the value is the checked one again', async () => {
    let settle: (text: null) => void = () => undefined;
    const validate = vi.fn(() => new Promise<null>((resolve) => (settle = resolve)));
    const answer = await open({ defaultValue: [ada], validate });
    await userEvent.type(input(), 'Zoe');
    await confirm();
    await userEvent.type(input(), 'k{Backspace}{Enter}');
    expect(chips()).toEqual(['Ada', 'Zoe']);
    settle(null);
    expect(await answered(answer)).toEqual([ada, 'Zoe']);
    expect(validate.mock.calls).toEqual([[[ada, 'Zoe']]]);
  });

  it.each([
    { title: 'an edit of the text', keys: ['k{Backspace}'] },
    { title: 'a chip whose text is typed again', keys: ['{Enter}', '{Backspace}{Backspace}', 'Zoe'] },
  ])('$title, and the box holds the checked text again: the answer of validate counts', async ({ keys }) => {
    let settle: (text: null) => void = () => undefined;
    const validate = vi.fn(() => new Promise<null>((resolve) => (settle = resolve)));
    const answer = await open({ defaultValue: [ada], validate });
    await userEvent.type(input(), 'Zoe');
    await confirm();
    for (const key of keys) await userEvent.type(input(), key);
    expect(chips()).toEqual(['Ada']);
    expect(input().value).toBe('Zoe');
    settle(null);
    expect(await answered(answer)).toEqual([ada, 'Zoe']);
    expect(validate.mock.calls).toEqual([[[ada, 'Zoe']]]);
  });

  it('a text in the box is part of the value, also when the chips are the checked ones again', async () => {
    let settle: (text: null) => void = () => undefined;
    const validate = vi.fn(() => new Promise<null>((resolve) => (settle = resolve)));
    const answer = await open({ defaultValue: [ada], validate });
    await confirm();
    await userEvent.type(input(), 'Zoe{Enter}K');
    await userEvent.click(document.querySelectorAll('.cck-chip__remove')[1]);
    expect(chips()).toEqual(['Ada']);
    expect(input().value).toBe('K');
    settle(null);
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.querySelector('dialog')?.open).toBe(true);
    await confirm();
    settle(null);
    expect(await answered(answer)).toEqual([ada, 'K']);
    expect(validate.mock.calls).toEqual([[[ada]], [[ada, 'K']]]);
  });

  it('a checked option chosen again from the list: the answer of validate counts', async () => {
    let settle: (text: null) => void = () => undefined;
    const validate = vi.fn(() => new Promise<null>((resolve) => (settle = resolve)));
    const answer = await open({ defaultValue: [ada], validate });
    await confirm();
    await userEvent.type(input(), '{Backspace}{Backspace}');
    expect(chips()).toEqual([]);
    await userEvent.type(input(), 'ad');
    await userEvent.click(await screen.findByRole('option', { name: 'Ada' }));
    expect(chips()).toEqual(['Ada']);
    settle(null);
    expect(await answered(answer)).toEqual([ada]);
    expect(validate.mock.calls).toEqual([[[ada]]]);
  });

  it('Enter makes a chip of a refused text: the message stays until the value changes', async () => {
    await open({ validate: () => 'Not this one.' });
    await userEvent.type(input(), 'Zoe');
    await confirm();
    await screen.findByText('Not this one.');
    await userEvent.type(input(), '{Enter}');
    expect(chips()).toEqual(['Zoe']);
    expect(screen.queryByText('Not this one.')).not.toBeNull();
    await userEvent.type(input(), '{Backspace}{Backspace}');
    expect(chips()).toEqual([]);
    expect(screen.queryByText('Not this one.')).toBeNull();
  });

  it.each(['Cancel', 'Escape'])('is dropped by %s, without a warning', async (how) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const answer = await open({ defaultValue: [ada, 'Kim'] });
    await userEvent.type(input(), 'Zoe');
    if (how === 'Cancel') await userEvent.click(part('cancel'));
    else {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).toBeNull();
      });
      await userEvent.keyboard('{Escape}');
    }
    expect(await answered(answer)).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('The visible part of a Prompt with a multiple Autocomplete', () => {
  const nearest = { block: 'nearest' };

  it('holds the text box on open', async () => {
    await open({ defaultValue: [ada] });
    await waitFor(() => {
      expect(document.activeElement).toBe(input());
    });
    expect(scrolled).toContainEqual({ element: input(), options: nearest });
  });

  it('needs no scrollIntoView, which a test environment may not have', async () => {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    await open({ defaultValue: [ada], validate: () => 'Too few.' });
    await waitFor(() => {
      expect(document.activeElement).toBe(input());
    });
    await confirm();
    await screen.findByText('Too few.');
    expect(chips()).toEqual(['Ada']);
  });

  it('holds the message and then the text box after each refused confirm', async () => {
    await open({ defaultValue: [ada], validate: () => 'Too few.' });
    for (const press of [1, 2]) {
      scrolled.length = 0;
      await confirm();
      const message = await screen.findByText('Too few.');
      await waitFor(() => {
        expect(scrolled.slice(-2), `press ${String(press)}`).toEqual([
          { element: message.closest('.cck-field-error'), options: nearest },
          { element: input(), options: nearest },
        ]);
      });
    }
  });

  it.each([
    { type: 'input', label: 'Name' },
    { type: 'autocomplete', label: 'Name', options: people, multiple: undefined },
  ])('is left alone for a field of the type $type with one value', async (field) => {
    await open({ ...field, validate: () => 'No.' } as never);
    await waitFor(() => {
      expect(document.activeElement?.tagName).toBe('INPUT');
    });
    fireEvent.click(part('confirm'));
    await screen.findByText('No.');
    expect(scrolled).toEqual([]);
  });
});
