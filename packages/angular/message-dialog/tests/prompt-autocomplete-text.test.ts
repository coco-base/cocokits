import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { stubOverlayApis } from './overlay-stubs';
import type { CckMessageDialog, CckPromptDialog, MessageDialogField } from '../index';
import { dialogElement, part, setup, type AnyRef } from './fixtures';

beforeEach(() => {
  stubOverlayApis();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
  document.body.innerHTML = '';
});

const ada = { id: 1 };
const people = [
  { value: ada, label: 'Ada' },
  { value: { id: 2 }, label: 'Grace' },
];
const confirm = (): Promise<void> => userEvent.click(part('confirm'));
const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox', { name: /^Person/ });

interface Answer {
  readonly ref: AnyRef;
  readonly seen: unknown[];
}

async function open(field: MessageDialogField<unknown>): Promise<Answer> {
  const host = await setup();
  const ref = host.dialogs.prompt({ title: 'Ask', field });
  const seen: unknown[] = [];
  ref.afterClosed().subscribe((value) => seen.push(value));
  await dialogElement();
  await screen.findByLabelText(/^Person/);
  return { ref, seen };
}
async function answered({ ref, seen }: Answer): Promise<unknown> {
  await vi.waitFor(() => {
    expect(ref.getState()).toBe('closed');
  });
  expect(seen).toHaveLength(1);
  return seen[0];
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
    expect(answer.ref.getState()).toBe('open');
    expect(input().value).toBe('');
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
    type Result<F extends MessageDialogField<unknown>> = Parameters<CckPromptDialog<F>['closed']['emit']>[0];
    expectTypeOf<Result<Single>>().toEqualTypeOf<City | string | null | undefined>();
    expectTypeOf<Result<Multiple>>().toEqualTypeOf<readonly (City | string)[] | undefined>();
    const ask = (dialogs: CckMessageDialog, options: readonly { value: City; label: string }[]): void => {
      dialogs
        .prompt({ title: 'Ask', field: { type: 'autocomplete', label: 'City', options } })
        .afterClosed()
        .subscribe((answer) => {
          expectTypeOf(answer).toEqualTypeOf<City | string | null | undefined>();
        });
      dialogs
        .prompt({ title: 'Ask', field: { type: 'autocomplete', label: 'City', options, multiple: true } })
        .afterClosed()
        .subscribe((answer) => {
          expectTypeOf(answer).toEqualTypeOf<readonly (City | string)[] | undefined>();
        });
    };
    expect(ask).toBeTypeOf('function');
  });
});
