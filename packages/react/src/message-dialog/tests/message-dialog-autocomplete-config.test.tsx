// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider } from '@cocokits/react-core';
import type { ComponentProps, ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AutocompleteConfigProvider, type AutocompleteConfig } from '../../autocomplete';
import { ChipListConfigProvider } from '../../chip-list';
import { MessageDialogProvider, type PromptDialogOptions } from '../index';
import { call, Grab, must, openDialog, stubTopLayer, track } from './fixtures';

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

type PromptField = PromptDialogOptions['field'];
type Wrap = (app: ReactElement) => ReactElement;
type ChipListKeys = Omit<ComponentProps<typeof ChipListConfigProvider>, 'children'>;

const ada = { id: 1 };
const grace = { id: 2 };
const people = [
  { value: ada, label: 'Ada' },
  { value: grace, label: 'Grace' },
];
const confirm = (): Promise<void> => userEvent.click(must('confirm'));
const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox');
/** The texts of the chips, in the order of the page. */
const chips = (): string[] =>
  [...document.querySelectorAll('.cck-chip-list .cck-chip')].map((chip) => chip.textContent.trim());

async function open(extra: Partial<PromptField>, wrap: Wrap): Promise<ReturnType<typeof track>> {
  render(
    wrap(
      <MessageDialogProvider>
        <Grab />
      </MessageDialogProvider>,
    ),
  );
  const field = { type: 'autocomplete', label: 'People', options: people, multiple: true, ...extra } as PromptField;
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

describe.each([
  {
    way: 'the app-wide key',
    autocomplete:
      (config: AutocompleteConfig): Wrap =>
      (app) => <ConfigProvider autocomplete={config}>{app}</ConfigProvider>,
    chipList:
      (config: ChipListKeys): Wrap =>
      (app) => <ConfigProvider chipList={config}>{app}</ConfigProvider>,
  },
  {
    way: 'the provider',
    autocomplete:
      (config: AutocompleteConfig): Wrap =>
      (app) => <AutocompleteConfigProvider {...config}>{app}</AutocompleteConfigProvider>,
    chipList:
      (config: ChipListKeys): Wrap =>
      (app) => <ChipListConfigProvider {...config}>{app}</ChipListConfigProvider>,
  },
])('A Prompt with a multiple Autocomplete below $way', ({ autocomplete, chipList }) => {
  it('requireSelection: takes no text that is no option, and keeps such a start value', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const answer = await open({ defaultValue: ['Zoe'] }, autocomplete({ requireSelection: true }));
    expect(chips()).toEqual(['Zoe']);
    await userEvent.type(input(), 'Xenia{Enter}');
    expect(chips()).toEqual(['Zoe']);
    // The Chip list empties its text box on Enter, also when the text is refused.
    expect(input().value).toBe('');
    await userEvent.type(input(), 'Xenia');
    await userEvent.tab();
    expect(input().value).toBe('Xenia');
    expect(chips()).toEqual(['Zoe']);
    await userEvent.clear(input());
    await userEvent.type(input(), 'ada{Enter}');
    expect(chips()).toEqual(['Zoe', 'Ada']);
    await confirm();
    expect(await answered(answer)).toEqual(['Zoe', ada]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('requireSelection: Confirm leaves an unknown text out, and validate does not get it', async () => {
    const validate = vi.fn(() => null);
    const answer = await open(
      { defaultValue: [ada], required: true, validate },
      autocomplete({ requireSelection: true }),
    );
    await userEvent.type(input(), 'Xenia');
    await confirm();
    expect(await answered(answer)).toEqual([ada]);
    expect(validate.mock.calls).toEqual([[[ada]]]);
  });

  it('requireSelection: Confirm takes the option that the text names', async () => {
    const answer = await open({ defaultValue: [ada] }, autocomplete({ requireSelection: true }));
    await userEvent.type(input(), 'GRACE');
    await confirm();
    expect(await answered(answer)).toEqual([ada, grace]);
  });

  it('requireSelection: an unknown text alone answers an empty list', async () => {
    const answer = await open({}, autocomplete({ requireSelection: true }));
    await userEvent.type(input(), 'Xenia');
    await confirm();
    expect(await answered(answer)).toEqual([]);
  });

  it('requireSelection: an unknown text alone is empty for required, and stays in the box', async () => {
    const answer = await open({ required: true }, autocomplete({ requireSelection: true }));
    await userEvent.type(input(), 'Xenia');
    await confirm();
    await screen.findByText('This field is required.');
    expect(openDialog()?.open).toBe(true);
    expect(answer.settled()).toBe(false);
    expect(input().value).toBe('Xenia');
  });

  it('optionConfig: gets the value and the label, and its disabled option is not taken', async () => {
    const optionConfig = vi.fn(({ value }: { readonly value: unknown }) => ({ disabled: value === grace }));
    const answer = await open({}, autocomplete({ optionConfig }));
    await userEvent.click(input());
    const option = await screen.findByRole('option', { name: 'Grace' });
    expect(option.getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(option);
    expect(chips()).toEqual([]);
    await userEvent.type(input(), 'grace{Enter}');
    expect(chips()).toEqual(['grace']);
    await userEvent.type(input(), 'ada');
    await confirm();
    expect(await answered(answer)).toEqual(['grace', ada]);
    expect(optionConfig).toHaveBeenCalled();
    for (const [option] of optionConfig.mock.calls)
      expect(people.some((known) => known.value === option.value)).toBe(true);
    expect(optionConfig).toHaveBeenCalledWith({ value: ada, label: 'Ada' });
  });

  it('optionConfig and requireSelection: the text of a disabled option is an unknown text', async () => {
    const optionConfig = ({ value }: { readonly value: unknown }): { disabled: boolean } => ({
      disabled: value === grace,
    });
    const answer = await open({}, autocomplete({ optionConfig, requireSelection: true }));
    await userEvent.type(input(), 'grace');
    await confirm();
    expect(await answered(answer)).toEqual([]);
  });

  it('the config of the Chip list does not change what is taken', async () => {
    const config = { max: 1, delimiter: ',', addOnPaste: true, addOnBlur: true };
    const answer = await open({ defaultValue: [ada] }, chipList(config));
    await userEvent.type(input(), 'Hopper, Grace');
    expect(chips()).toEqual(['Ada']);
    await userEvent.keyboard('{Enter}');
    expect(chips()).toEqual(['Ada', 'Hopper, Grace']);
    await userEvent.paste('Zoe,Kim');
    expect(chips()).toEqual(['Ada', 'Hopper, Grace']);
    expect(input().value).toBe('Zoe,Kim');
    await userEvent.tab();
    expect(chips()).toEqual(['Ada', 'Hopper, Grace']);
    await confirm();
    expect(await answered(answer)).toEqual([ada, 'Hopper, Grace', 'Zoe,Kim']);
  });

  it('a single Autocomplete follows requireSelection as before', async () => {
    const answer = await open({ multiple: false }, autocomplete({ requireSelection: true }));
    await userEvent.type(input(), 'Xenia');
    await confirm();
    expect(await answered(answer)).toBeNull();
  });

  it('a single Autocomplete asks optionConfig with the value and the label', async () => {
    const optionConfig = vi.fn(({ value }: { readonly value: unknown }) => ({ disabled: value === grace }));
    const options = [...people, { value: 'kim', label: 'Kim', disabled: true }];
    const answer = await open({ multiple: false, options }, autocomplete({ optionConfig }));
    await userEvent.click(input());
    const grayed = await screen.findByRole('option', { name: 'Grace' });
    expect(grayed.getAttribute('aria-disabled')).toBe('true');
    await userEvent.click(grayed);
    expect(input().value).toBe('');
    // An option that the field itself disables stays disabled, whatever the config says.
    expect(screen.getByRole('option', { name: 'Kim' }).getAttribute('aria-disabled')).toBe('true');
    expect(optionConfig).toHaveBeenCalledWith({ value: grace, label: 'Grace' });
    for (const [option] of optionConfig.mock.calls)
      expect(options.some((known) => known.value === option.value)).toBe(true);
    await userEvent.type(input(), 'ada');
    await confirm();
    expect(await answered(answer)).toBe(ada);
  });
});
