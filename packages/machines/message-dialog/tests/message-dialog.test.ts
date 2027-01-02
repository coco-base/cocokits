import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import {
  addFieldText,
  getChipOptions,
  getFieldChips,
  getInitialFieldValue,
  getMessageDialogAnswer,
  getMessageDialogProps,
  getOptionKey,
  isFieldEdited,
  isFieldEmpty,
  messageDialogAnatomy,
  messageDialogLabels,
  messageDialogMeta,
  readFieldChips,
  validateField,
  type MessageDialogField,
  type MessageDialogFieldValue,
  type MessageDialogOutcome,
  type MessageDialogType,
} from '../index';

const options = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
];
const dataKeys = (props: object): string[] =>
  Object.entries(props)
    .filter(([name, value]) => name.startsWith('data-') && value !== undefined)
    .map(([name]) => name);

describe('anatomy and meta', () => {
  it('has the five parts with their classes', () => {
    expect(messageDialogAnatomy.classes).toEqual({
      root: 'cck-message-dialog',
      icon: 'cck-message-dialog__icon',
      field: 'cck-message-dialog__field',
      cancel: 'cck-message-dialog__cancel',
      confirm: 'cck-message-dialog__confirm',
    });
  });

  it('declares data-type and data-pending, roles, keyboard rows and default elements', () => {
    expect(messageDialogMeta.dataAttrs.root).toEqual(['data-type']);
    expect(messageDialogMeta.dataAttrs.confirm).toEqual(['data-pending']);
    expect(messageDialogMeta.dataAttrDetails?.['data-type']?.values).toEqual(['alert', 'confirm', 'prompt']);
    expect(messageDialogMeta.roles.root).toBeNull();
    expect(messageDialogMeta.keyboard.map((row) => row.key)).toContain('Escape');
    expect(messageDialogMeta.defaultElements).toMatchObject({ field: 'form', confirm: 'button' });
    expect(messageDialogMeta.apg).toContain('alertdialog');
  });

  it('declares every data-* attribute getMessageDialogProps emits, and only those', () => {
    const parts = getMessageDialogProps({ type: 'prompt', fieldId: 'f', pending: true });
    for (const part of ['root', 'icon', 'field', 'cancel', 'confirm'] as const) {
      expect(dataKeys(parts[part])).toEqual([...messageDialogMeta.dataAttrs[part]]);
    }
    const idle = getMessageDialogProps({ type: 'alert' });
    expect(dataKeys(idle.confirm)).toEqual([]);
  });
});

describe('labels', () => {
  it('has the default texts', () => {
    expect(messageDialogLabels).toEqual({
      confirm: 'OK',
      cancel: 'Cancel',
      close: 'Close',
      required: 'This field is required.',
    });
  });
});

describe('getMessageDialogProps', () => {
  it.each<MessageDialogType>(['alert', 'confirm', 'prompt'])('sets data-type %s on the root', (type) => {
    expect(getMessageDialogProps({ type }).root).toEqual({ class: 'cck-message-dialog', 'data-type': type });
  });

  it('makes the icon decorative and the field a novalidate form with its id', () => {
    const parts = getMessageDialogProps({ type: 'prompt', fieldId: 'f1' });
    expect(parts.icon['aria-hidden']).toBe('true');
    expect(parts.field).toEqual({ class: 'cck-message-dialog__field', id: 'f1', noValidate: true });
  });

  it('gives Alert and Confirm a button confirm and the Prompt a submit linked to the field', () => {
    expect(getMessageDialogProps({ type: 'alert' }).confirm).toMatchObject({ type: 'button', form: undefined });
    expect(getMessageDialogProps({ type: 'confirm' }).confirm.type).toBe('button');
    expect(getMessageDialogProps({ type: 'prompt', fieldId: 'f1' }).confirm).toMatchObject({
      type: 'submit',
      form: 'f1',
    });
    expect(getMessageDialogProps({ type: 'alert' }).cancel.type).toBe('button');
  });

  it('marks the confirm pending with aria-busy and aria-disabled, never disabled', () => {
    const confirm = getMessageDialogProps({ type: 'prompt', fieldId: 'f', pending: true }).confirm;
    expect(confirm['data-pending']).toBe('');
    expect(confirm['aria-busy']).toBe('true');
    expect(confirm['aria-disabled']).toBe('true');
    expect(confirm).not.toHaveProperty('disabled');
    const idle = getMessageDialogProps({ type: 'prompt', fieldId: 'f' }).confirm;
    expect([idle['data-pending'], idle['aria-busy'], idle['aria-disabled']]).toEqual([undefined, undefined, undefined]);
  });
});

type Case = readonly [string, MessageDialogField<unknown>, unknown, unknown, boolean];
const cases: readonly Case[] = [
  ['input', { type: 'input', label: 'L' }, '', 'x', true],
  ['textarea', { type: 'textarea', label: 'L' }, '', 'x', true],
  ['select', { type: 'select', label: 'L', options }, null, 'a', true],
  ['select multiple', { type: 'select', label: 'L', options, multiple: true }, [], ['a'], true],
  ['radio', { type: 'radio', label: 'L', options }, null, 'a', true],
  ['checkbox', { type: 'checkbox', label: 'L' }, false, true, true],
  ['checkbox-group', { type: 'checkbox-group', label: 'L', options }, [], ['a'], true],
  ['autocomplete', { type: 'autocomplete', label: 'L', options }, null, 'a', true],
  ['autocomplete multiple', { type: 'autocomplete', label: 'L', options, multiple: true }, [], ['b'], true],
];

describe('getInitialFieldValue and isFieldEmpty', () => {
  it.each(cases)('%s: start value, empty verdict', (_name, field, start, filled) => {
    expect(getInitialFieldValue(field)).toEqual(start);
    expect(isFieldEmpty(field, start as never)).toBe(true);
    expect(isFieldEmpty(field, filled as never)).toBe(false);
  });

  it('starts at the defaultValue when there is one', () => {
    expect(getInitialFieldValue({ type: 'input', label: 'L', defaultValue: 'Inbox' })).toBe('Inbox');
    expect(getInitialFieldValue({ type: 'select', label: 'L', options, defaultValue: 'b' })).toBe('b');
    expect(getInitialFieldValue({ type: 'checkbox', label: 'L', defaultValue: true })).toBe(true);
    expect(getInitialFieldValue({ type: 'checkbox-group', label: 'L', options, defaultValue: ['a'] })).toEqual(['a']);
  });

  it('keeps an empty-looking default as given and judges it empty', () => {
    const field: MessageDialogField<unknown> = { type: 'input', label: 'L', defaultValue: '' };
    expect(getInitialFieldValue(field)).toBe('');
    expect(isFieldEmpty(field, '')).toBe(true);
  });
});

describe('validateField', () => {
  it('passes with nothing to check', () => {
    expect(validateField({ type: 'input', label: 'L' }, 'x')).toBeNull();
    expect(validateField({ type: 'input', label: 'L', required: true }, 'x')).toBeNull();
  });

  it('returns the required text for an empty required value and does not call validate', () => {
    const validate = vi.fn(() => 'never');
    const field: MessageDialogField<unknown> = { type: 'input', label: 'L', required: true, validate };
    expect(validateField(field, '')).toBe('This field is required.');
    expect(validateField(field, '', 'Fill it.')).toBe('Fill it.');
    expect(validate).not.toHaveBeenCalled();
  });

  it('does not require an empty value when required is not set', () => {
    const validate = vi.fn(() => null);
    expect(validateField({ type: 'input', label: 'L', validate }, '')).toBeNull();
    expect(validate).toHaveBeenCalledWith('');
  });

  it('returns the text of a validate that answers at once, and null for nothing', () => {
    const taken = (value: string): string | null => (value === 'Inbox' ? 'This name is taken.' : null);
    const field: MessageDialogField<unknown> = { type: 'input', label: 'L', validate: taken };
    expect(validateField(field, 'Inbox')).toBe('This name is taken.');
    expect(validateField(field, 'Other')).toBeNull();
    expect(validateField({ type: 'input', label: 'L', validate: () => undefined }, 'x')).toBeNull();
  });

  it('returns the Promise of an async validate untouched', async () => {
    const validate = vi.fn(() => Promise.resolve('Nope'));
    const result = validateField({ type: 'input', label: 'L', validate }, 'x');
    expect(result).toBeInstanceOf(Promise);
    await expect(result).resolves.toBe('Nope');
    const fine = validateField({ type: 'input', label: 'L', validate: () => Promise.resolve(null) }, 'x');
    await expect(fine).resolves.toBeNull();
    expect(validate).toHaveBeenCalledTimes(1);
  });
});

interface City {
  readonly id: number;
}

// The signature of a `prompt` call: the result type follows the inline config.
declare function prompt<F extends MessageDialogField<unknown>>(options: {
  title: string;
  field: F;
}): Promise<MessageDialogFieldValue<F> | undefined>;
describe('MessageDialogFieldValue', () => {
  const title = 't';

  it('gives the result type of each member', () => {
    const run = (): void => {
      expectTypeOf(prompt({ title, field: { type: 'input', label: 'Name' } })).resolves.toEqualTypeOf<
        string | undefined
      >();
      expectTypeOf(
        prompt({
          title,
          field: { type: 'input', label: 'Name', validate: (v) => (v === 'Inbox' ? 'This name is taken.' : null) },
        }),
      ).resolves.toEqualTypeOf<string | undefined>();
      expectTypeOf(
        prompt({ title, field: { type: 'textarea', label: 'Why', defaultValue: '', rows: 3 } }),
      ).resolves.toEqualTypeOf<string | undefined>();
      expectTypeOf(
        prompt({
          title,
          field: {
            type: 'select',
            label: 'Role',
            options: [
              { value: 'admin', label: 'Admin' },
              { value: 'viewer', label: 'Viewer', disabled: true },
            ],
          },
        }),
      ).resolves.toEqualTypeOf<string | null | undefined>();
      expectTypeOf(
        prompt({
          title,
          field: { type: 'select', label: 'Role', multiple: true, options: [{ value: 'admin', label: 'Admin' }] },
        }),
      ).resolves.toEqualTypeOf<readonly string[] | undefined>();
      expectTypeOf(
        prompt({
          title,
          field: { type: 'autocomplete', label: 'Who', multiple: true, options: [{ value: 'a', label: 'A' }] },
        }),
      ).resolves.toEqualTypeOf<readonly string[] | undefined>();
      expectTypeOf(prompt({ title, field: { type: 'checkbox', label: 'Accept' } })).resolves.toEqualTypeOf<
        boolean | undefined
      >();
      expectTypeOf(
        prompt({
          title,
          field: { type: 'checkbox-group', label: 'Notify', options: [{ value: 'email', label: 'Email' }] },
        }),
      ).resolves.toEqualTypeOf<readonly string[] | undefined>();
      expectTypeOf(
        prompt({
          title,
          field: {
            type: 'radio',
            label: 'Plan',
            options: [{ value: 1, label: 'One' }],
            validate: (v) => (v === 1 ? 'no' : null),
          },
        }),
      ).resolves.toEqualTypeOf<number | null | undefined>();
    };
    expect(run).toBeTypeOf('function');
  });

  it('has the typed text in the answer of an autocomplete field, and in no other choice field', () => {
    type Answer<K, M extends boolean> = MessageDialogFieldValue<{
      type: K;
      label: string;
      multiple: M;
      options: { value: City; label: string }[];
    }>;
    expectTypeOf<Answer<'autocomplete', false>>().toEqualTypeOf<City | string | null>();
    expectTypeOf<Answer<'autocomplete', true>>().toEqualTypeOf<readonly (City | string)[]>();
    expectTypeOf<Answer<'select', false>>().toEqualTypeOf<City | null>();
    expectTypeOf<Answer<'select', true>>().toEqualTypeOf<readonly City[]>();
    expectTypeOf<Answer<'radio', false>>().toEqualTypeOf<City | null>();
  });

  it('takes a typed text as the default of an autocomplete field, and gives it to validate', () => {
    const city: City = { id: 1 };
    const options = [{ value: city, label: 'Oslo' }];
    const single: MessageDialogField<City> = {
      type: 'autocomplete',
      label: 'City',
      options,
      defaultValue: 'Bergen',
      validate: (value) => {
        expectTypeOf(value).toEqualTypeOf<City | string | null>();
        return value === 'Bergen' ? 'Closed.' : null;
      },
    };
    const multiple: MessageDialogField<City> = {
      type: 'autocomplete',
      label: 'Cities',
      options,
      multiple: true,
      defaultValue: [city, 'Bergen'],
      validate: (value) => {
        expectTypeOf(value).toEqualTypeOf<readonly (City | string)[]>();
        return null;
      },
    };
    // @ts-expect-error a select has no typed text
    const select: MessageDialogField<City> = { type: 'select', label: 'City', options, defaultValue: 'Bergen' };
    expect([single, multiple, select].map((field) => field.defaultValue)).toEqual([
      'Bergen',
      [city, 'Bergen'],
      'Bergen',
    ]);
  });

  it('refuses members that do not belong to the type', () => {
    // @ts-expect-error options on input
    const bad: MessageDialogField = { type: 'input', label: 'Name', options: [] };
    // @ts-expect-error multiple on radio
    const bad2: MessageDialogField = { type: 'radio', label: 'Plan', options: [], multiple: true };
    expect([bad, bad2]).toHaveLength(2);
  });
});

describe('getMessageDialogAnswer', () => {
  it.each<[MessageDialogType, MessageDialogOutcome, boolean | string | undefined]>([
    ['alert', 'confirm', undefined],
    ['alert', 'cancel', undefined],
    ['alert', 'unanswered', undefined],
    ['confirm', 'confirm', true],
    ['confirm', 'cancel', false],
    ['confirm', 'unanswered', false],
    ['prompt', 'confirm', 'typed'],
    ['prompt', 'cancel', undefined],
    ['prompt', 'unanswered', undefined],
  ])('answers a %s dialog that ended as %s with %s', (type, outcome, answer) => {
    // The field value is given each time: only the confirm press of a Prompt may answer with it.
    expect(getMessageDialogAnswer(type, outcome, 'typed')).toBe(answer);
  });

  it('keeps an empty field value apart from a cancel', () => {
    expect(getMessageDialogAnswer('prompt', 'confirm', null)).toBeNull();
    expect(getMessageDialogAnswer('prompt', 'confirm', false)).toBe(false);
  });
});

describe('the chips of a multiple autocomplete', () => {
  const ada = { id: 1 };
  const grace = { id: 2 };
  const options = [
    { value: ada, label: 'Ada' },
    { value: grace, label: 'Ada' },
    { value: 'x', label: 'Xenia', disabled: true },
  ];
  const keys = (value: readonly unknown[]): string[] => getFieldChips(options, value).map((chip) => chip.key);

  it('gives each value a chip with its own key and its text, also when two options have the same text', () => {
    const chips = getFieldChips(options, [grace, 'Zoe', ada]);
    expect(chips.map((chip) => chip.label)).toEqual(['Ada', 'Zoe', 'Ada']);
    expect(new Set(chips.map((chip) => chip.key)).size).toBe(3);
    expect(chips[0]?.key).toBe(getOptionKey(1));
  });

  it('reads the chips back as the values, in their order', () => {
    expect(readFieldChips(options, [], keys([grace, 'Zoe', ada]))).toEqual([grace, 'Zoe', ada]);
  });

  it('takes a typed text as the enabled option it names, once, else as the text', () => {
    expect(readFieldChips(options, [], ['ADA'])).toEqual([ada]);
    expect(readFieldChips(options, [ada], [...keys([ada]), 'ada'])).toEqual([ada]);
    expect(readFieldChips(options, [], ['Xenia'])).toEqual(['Xenia']);
  });

  it('takes no new typed text with requireSelection, but keeps one it held', () => {
    expect(readFieldChips(options, ['Zoe'], ['Zoe', 'Max', 'ada'], true)).toEqual(['Zoe', ada]);
    expect(readFieldChips(options, [], ['Xenia', getOptionKey(1)], true)).toEqual([grace]);
  });

  it('keeps a value the field held twice', () => {
    expect(readFieldChips(options, [ada, ada, 'Zoe'], keys([ada, ada]))).toEqual([ada, ada]);
  });

  it('keeps a value that is no option and no text', () => {
    expect(readFieldChips(options, [7], [...keys([7]), 'Zoe'])).toEqual([7, 'Zoe']);
  });

  it('keeps values apart that are no option and have the same text', () => {
    const [first, second] = [{ id: 7 }, { id: 8 }];
    const held = [first, second, 1, '1'];
    const [, ...rest] = keys(held);
    expect(new Set(keys(held)).size).toBe(4);
    expect(getFieldChips(options, held).map((chip) => chip.label)).toEqual([
      '[object Object]',
      '[object Object]',
      '1',
      '1',
    ]);
    expect(readFieldChips(options, held, rest)).toEqual([second, 1, '1']);
    expect(readFieldChips(options, held, rest)[0]).toBe(second);
    expect(readFieldChips(options, held, [...keys(held), 'Zoe'])).toEqual([...held, 'Zoe']);
  });

  it('never takes a typed text for the key of a value', () => {
    const held = [{ id: 7 }, 1];
    const typed = held.map(String);
    expect(keys(held)).not.toEqual(expect.arrayContaining([typed[0]]));
    expect(readFieldChips(options, held, [...keys(held), ...typed])).toEqual([...held, ...typed]);
  });

  it('gives the same array back when nothing changed', () => {
    const held = [ada, 'Zoe'];
    expect(readFieldChips(options, held, keys(held))).toBe(held);
    expect(readFieldChips(options, held, [...keys(held), 'ada', 'Zoe', '  '])).toBe(held);
    expect(readFieldChips(options, held, [...keys(held), 'Kim'], true)).toBe(held);
  });

  it('with requireSelection, takes no text that names no option and keeps what it holds', () => {
    expect(readFieldChips(options, ['Zoe'], [...keys(['Zoe']), 'Kim', 'ada'], true)).toEqual(['Zoe', ada]);
    expect(addFieldText(options, ['Zoe'], 'Kim', true)).toEqual(['Zoe']);
    expect(addFieldText(options, [], 'Xenia', true)).toEqual([]);
  });

  it('adds the text of the text box as the single field takes it, once', () => {
    const held = [grace, 'Zoe'];
    expect(addFieldText(options, held, ' ada ', false)).toEqual([grace, 'Zoe', ada]);
    expect(addFieldText(options, held, 'Kim', false)).toEqual([grace, 'Zoe', 'Kim']);
    expect(addFieldText(options, held, 'Xenia', false)).toEqual([grace, 'Zoe', 'Xenia']);
    expect(addFieldText(options, held, 'Zoe', false)).toBe(held);
    expect(addFieldText(options, held, '  ', false)).toBe(held);
  });

  it('never takes an option without a value for a text, as the Autocomplete', () => {
    expect(addFieldText([{ value: null, label: 'None' }], [], 'none', false)).toEqual(['none']);
  });

  it('asks optionConfig with the value and the label only, and not for a disabled option', () => {
    const optionConfig = vi.fn(({ value }: { readonly value: unknown }) => ({ disabled: value === grace }));
    const merged = getChipOptions(options, optionConfig);
    expect(optionConfig.mock.calls).toEqual([[{ value: ada, label: 'Ada' }], [{ value: grace, label: 'Ada' }]]);
    expect(merged.map((option) => option.disabled === true)).toEqual([false, true, true]);
    expect(getChipOptions(options, undefined)).toEqual(options);
  });

  it('tells whether the values changed since the confirm press', () => {
    expect(isFieldEdited(null, [ada])).toBe(false);
    expect(isFieldEdited([ada, 'Zoe'], [ada, 'Zoe'])).toBe(false);
    expect(isFieldEdited([ada, 'Zoe'], [ada, 'Zoey'])).toBe(true);
    expect(isFieldEdited([ada, 'Zoe'], [ada])).toBe(true);
  });

  it('gives a text that stands twice in the start value two keys', () => {
    expect(new Set(keys(['Zoe', 'Zoe'])).size).toBe(2);
    expect(readFieldChips(options, ['Zoe', 'Zoe'], keys(['Zoe', 'Zoe']).slice(1))).toEqual(['Zoe']);
  });
});
