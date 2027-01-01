// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import type { MessageDialogApi, MessageDialogField, PromptDialogOptions, PromptDialogProps } from '../index';
import { call, must, openDialog, Provider, stubTopLayer, track } from './fixtures';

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

const ada = { id: 1 };
const people = [
  { value: ada, label: 'Ada' },
  { value: { id: 2 }, label: 'Grace' },
];
const confirm = (): Promise<void> => userEvent.click(must('confirm'));
const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox', { name: 'Person' });

async function open(field: PromptDialogOptions['field']): Promise<ReturnType<typeof track>> {
  render(<Provider />);
  const answer = track(call((dialogs) => dialogs.prompt({ title: 'Ask', field })));
  await screen.findByRole('dialog', { name: 'Ask' });
  return answer;
}
async function answered(answer: ReturnType<typeof track>): Promise<unknown> {
  await waitFor(() => {
    expect(answer.settled()).toBe(true);
  });
  return answer.value();
}

describe('A typed text in the Autocomplete field of a Prompt', () => {
  it('is the answer after a press on Confirm, and validate gets it', async () => {
    const validate = vi.fn(() => null);
    const answer = await open({ type: 'autocomplete', label: 'Person', options: people, required: true, validate });
    await userEvent.type(input(), 'Zoe');
    await confirm();
    expect(await answered(answer)).toBe('Zoe');
    expect(validate).toHaveBeenCalledWith('Zoe');
  });

  it('is the answer after Enter', async () => {
    const answer = await open({ type: 'autocomplete', label: 'Person', options: people });
    await userEvent.type(input(), 'Zoe{Enter}');
    expect(await answered(answer)).toBe('Zoe');
  });

  it('gives the option it names', async () => {
    const answer = await open({ type: 'autocomplete', label: 'Person', options: people });
    await userEvent.type(input(), 'ada');
    await confirm();
    expect(await answered(answer)).toBe(ada);
  });

  it('shows as the start value', async () => {
    const answer = await open({ type: 'autocomplete', label: 'Person', options: people, defaultValue: 'Zoe' });
    expect(input().value).toBe('Zoe');
    await confirm();
    expect(await answered(answer)).toBe('Zoe');
  });

  it('multiple: is an item of the list after a press on Confirm', async () => {
    const answer = await open({
      type: 'autocomplete',
      label: 'Person',
      options: people,
      multiple: true,
      defaultValue: [ada],
    });
    await userEvent.type(input(), 'Zoe');
    await confirm();
    expect(await answered(answer)).toEqual([ada, 'Zoe']);
  });

  it('multiple: Enter adds it, and the next Enter confirms', async () => {
    const answer = await open({ type: 'autocomplete', label: 'Person', options: people, multiple: true });
    await userEvent.type(input(), 'Zoe{Enter}');
    expect(openDialog()?.open).toBe(true);
    expect(input().value).toBe('');
    expect(answer.settled()).toBe(false);
    await userEvent.keyboard('{Enter}');
    expect(await answered(answer)).toEqual(['Zoe']);
  });

  it('has the typed text in the type of the answer', () => {
    interface City {
      readonly id: number;
    }
    interface Single {
      readonly type: 'autocomplete';
      readonly label: string;
      readonly options: readonly { value: City; label: string }[];
    }
    type Multiple = Single & { readonly multiple: true };
    type Result<F extends MessageDialogField<unknown>> = Parameters<NonNullable<PromptDialogProps<F>['onClose']>>[0];
    expectTypeOf<Result<Single>>().toEqualTypeOf<City | string | null | undefined>();
    expectTypeOf<Result<Multiple>>().toEqualTypeOf<readonly (City | string)[] | undefined>();
    const ask = (dialogs: MessageDialogApi, options: readonly { value: City; label: string }[]): void => {
      expectTypeOf(
        dialogs.prompt({ title: 'Ask', field: { type: 'autocomplete', label: 'City', options } }),
      ).resolves.toEqualTypeOf<City | string | null | undefined>();
      expectTypeOf(
        dialogs.prompt({ title: 'Ask', field: { type: 'autocomplete', label: 'City', options, multiple: true } }),
      ).resolves.toEqualTypeOf<readonly (City | string)[] | undefined>();
    };
    expect(ask).toBeTypeOf('function');
  });
});
