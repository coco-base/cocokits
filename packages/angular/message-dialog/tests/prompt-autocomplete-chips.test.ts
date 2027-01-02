import type { Provider } from '@angular/core';
import { provideCckAutocompleteConfig } from '@cocokits/angular/autocomplete';
import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubOverlayApis } from './overlay-stubs';
import type { MessageDialogField } from '../index';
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
const grace = { id: 2 };
const field = {
  type: 'autocomplete' as const,
  label: 'Person',
  multiple: true as const,
  options: [
    { value: ada, label: 'Ada' },
    { value: grace, label: 'Grace' },
  ],
};
const chips = (): string[] =>
  [...document.querySelectorAll('.cck-chip-list .cck-chip')].map((chip) => chip.textContent.trim());
const removeButtons = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('.cck-chip-list .cck-chip__remove'),
];
const confirm = (): Promise<void> => userEvent.click(part('confirm'));
const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox', { name: /^Person/ });

interface Answer {
  readonly ref: AnyRef;
  readonly seen: unknown[];
}

async function open(field: MessageDialogField<unknown>, providers: Provider[] = []): Promise<Answer> {
  const host = await setup(providers);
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

describe('The multiple Autocomplete field of a Prompt', () => {
  it('shows each chosen option as a chip, and the chips are the answer', async () => {
    const answer = await open(field);
    await userEvent.click(input());
    await userEvent.click(await screen.findByRole('option', { name: 'Ada' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Grace' }));
    expect(chips()).toEqual(['Ada', 'Grace']);
    await confirm();
    expect(await answered(answer)).toEqual([ada, grace]);
  });

  it('shows the start values, starts in the text box and removes a value with its chip', async () => {
    const answer = await open({ ...field, defaultValue: [ada, 'Zoe'] });
    expect(chips()).toEqual(['Ada', 'Zoe']);
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(input());
    });
    await userEvent.click(removeButtons()[0]);
    expect(chips()).toEqual(['Zoe']);
    await confirm();
    expect(await answered(answer)).toEqual(['Zoe']);
  });

  it('filters the options by their label and takes a typed label as its option', async () => {
    const answer = await open(field);
    await userEvent.type(input(), 'gra');
    await vi.waitFor(() => {
      expect(screen.getAllByRole('option').map((option) => option.textContent.trim())).toEqual(['Grace']);
    });
    await userEvent.type(input(), 'ce{Enter}');
    expect(chips()).toEqual(['Grace']);
    await confirm();
    expect(await answered(answer)).toEqual([grace]);
  });

  it('puts the focus in the text box, not on a chip, when the value is refused', async () => {
    await open({ ...field, defaultValue: [ada], validate: () => 'Choose two people.' });
    await confirm();
    await screen.findByText('Choose two people.');
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(input());
    });
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('removes the right one of two start values that are no option and have the same text', async () => {
    const [first, second] = [{ id: 7 }, { id: 8 }];
    const answer = await open({ ...field, defaultValue: [first, second] });
    expect(chips()).toEqual(['[object Object]', '[object Object]']);
    await userEvent.click(removeButtons()[0]);
    expect(chips()).toEqual(['[object Object]']);
    await userEvent.type(input(), 'ada{Enter}');
    await confirm();
    const values = (await answered(answer)) as unknown[];
    expect(values).toHaveLength(2);
    expect(values[0]).toBe(second);
    expect(values[1]).toBe(ada);
  });

  it('keeps one chip per value when the start value has a value twice', async () => {
    const warned = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
    const answer = await open({ ...field, defaultValue: [ada, ada, 'Zoe'] });
    expect(chips()).toEqual(['Ada', 'Ada', 'Zoe']);
    await userEvent.click(removeButtons()[2]);
    expect(chips()).toEqual(['Ada', 'Ada']);
    for (const spy of warned) expect(spy).not.toHaveBeenCalled();
    await confirm();
    expect(await answered(answer)).toEqual([ada, ada]);
  });

  it('takes no typed text that names no option when the config asks for a selection', async () => {
    const answer = await open({ ...field, defaultValue: ['Start'] }, [
      provideCckAutocompleteConfig({ requireSelection: true }),
    ]);
    await userEvent.type(input(), 'Zoe{Enter}');
    await userEvent.type(input(), 'ada{Enter}');
    await userEvent.type(input(), 'Max');
    await confirm();
    expect(await answered(answer)).toEqual(['Start', ada]);
  });
});
