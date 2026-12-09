import { describe, expect, it } from 'vitest';
import { formFieldIds } from '../../form-field';
import { getNumberFieldProps, numberFieldAnatomy, numberFieldLabels, numberFieldMeta } from '../index';

const ids = formFieldIds('quantity', { hints: [undefined], errors: [undefined] });

const dataKeys = (props: object): string[] =>
  Object.entries(props)
    .filter(([key, value]) => key.startsWith('data-') && value !== undefined)
    .map(([key]) => key);

const en = { locale: 'en-US' };

describe('numberFieldAnatomy', () => {
  it('names the classes of the Anatomy table', () => {
    expect(numberFieldAnatomy.classes).toEqual({
      root: 'cck-number-field',
      input: 'cck-number-field__input',
      increment: 'cck-number-field__increment',
      decrement: 'cck-number-field__decrement',
    });
  });
});

describe('getNumberFieldProps root', () => {
  it('is a group with the class and no data attribute for an empty field', () => {
    const { root } = getNumberFieldProps({ ...en, value: null });
    expect(root).toMatchObject({ class: 'cck-number-field', role: 'group' });
    expect(dataKeys(root)).toEqual([]);
    expect(Object.values(root)).not.toContain('false');
  });

  it('renders exactly the data attributes of the meta when every fact is true', () => {
    const { root } = getNumberFieldProps({
      ...en,
      value: 1,
      disabled: true,
      readOnly: true,
      required: true,
      invalid: true,
      pending: true,
      touched: true,
      dirty: true,
      submitted: true,
      focused: true,
    });
    expect(dataKeys(root).sort()).toEqual([...numberFieldMeta.dataAttrs.root].sort());
  });

  it('is filled for a number, also 0, and not for null', () => {
    expect(dataKeys(getNumberFieldProps({ ...en, value: 0 }).root)).toContain('data-filled');
    expect(dataKeys(getNumberFieldProps({ ...en, value: null }).root)).not.toContain('data-filled');
  });
});

describe('getNumberFieldProps input', () => {
  it('has the fixed attributes and no name', () => {
    const { input } = getNumberFieldProps({ ...en, value: null });
    expect(input).toMatchObject({
      class: 'cck-number-field__input',
      type: 'text',
      role: 'spinbutton',
      autocomplete: 'off',
      autocorrect: 'off',
      spellcheck: 'false',
      value: '',
    });
    expect(input).not.toHaveProperty('name');
  });

  it('has no value attributes for null and no limits', () => {
    const { input } = getNumberFieldProps({ ...en, value: null });
    expect(input['aria-valuenow']).toBeUndefined();
    expect(input['aria-valuetext']).toBeUndefined();
    expect(input['aria-valuemin']).toBeUndefined();
    expect(input['aria-valuemax']).toBeUndefined();
  });

  it('has the value, the limits and the formatted text of a EUR price', () => {
    const { input } = getNumberFieldProps({
      ...en,
      value: 1234.5,
      min: 0,
      max: 5000,
      formatOptions: { style: 'currency', currency: 'EUR' },
    });
    expect(input).toMatchObject({
      value: '€1,234.50',
      'aria-valuenow': 1234.5,
      'aria-valuemin': 0,
      'aria-valuemax': 5000,
      'aria-valuetext': '€1,234.50',
    });
  });

  it('has the facts of the control: required, disabled and read-only', () => {
    const { input } = getNumberFieldProps({ ...en, value: 1, required: true, disabled: true, readOnly: true });
    expect(input).toMatchObject({ 'aria-required': 'true', disabled: true, readonly: true });
  });

  it('shows aria-invalid only after touch or submit, while data-invalid is always there', () => {
    const untouched = getNumberFieldProps({ ...en, value: 1, invalid: true });
    expect(untouched.input['aria-invalid']).toBeUndefined();
    expect(dataKeys(untouched.root)).toContain('data-invalid');
    expect(getNumberFieldProps({ ...en, value: 1, invalid: true, touched: true }).input['aria-invalid']).toBe('true');
    expect(getNumberFieldProps({ ...en, value: 1, invalid: true, submitted: true }).input['aria-invalid']).toBe('true');
  });

  it('treats a value beyond max as invalid in the same three cases', () => {
    const base = { ...en, value: 500, max: 100 };
    const untouched = getNumberFieldProps(base);
    expect(dataKeys(untouched.root)).toContain('data-invalid');
    expect(untouched.input['aria-invalid']).toBeUndefined();
    expect(getNumberFieldProps({ ...base, touched: true }).input['aria-invalid']).toBe('true');
    expect(getNumberFieldProps({ ...base, submitted: true }).input['aria-invalid']).toBe('true');
    expect(dataKeys(getNumberFieldProps({ ...en, value: 5, max: 100 }).root)).not.toContain('data-invalid');
  });

  it('lists the author ids first, then the hint and error ids of the field', () => {
    const { input } = getNumberFieldProps({ ...en, value: 1, ariaDescribedBy: 'mine' }, { ids });
    expect(input['aria-describedby']).toBe(['mine', ...(ids.hints ?? []), ...(ids.errors ?? [])].join(' '));
  });

  it('takes the id of the field, and the author id wins', () => {
    expect(getNumberFieldProps({ ...en, value: 1 }, { ids }).input.id).toBe(ids.control);
    expect(getNumberFieldProps({ ...en, value: 1, id: 'own' }, { ids }).input.id).toBe('own');
  });

  it('gives the form attribute to the visible input', () => {
    expect(getNumberFieldProps({ ...en, value: 1, form: 'order' }).input.form).toBe('order');
    expect(getNumberFieldProps({ ...en, value: 1 }).input.form).toBeUndefined();
  });

  it.each([
    ['no min', {}, 'text'],
    ['min -5', { min: -5 }, 'text'],
    ['min 0, default digits', { min: 0 }, 'decimal'],
    ['min 0, no fraction digits', { min: 0, formatOptions: { maximumFractionDigits: 0 } }, 'numeric'],
    ['an author value', { inputMode: 'numeric' }, 'numeric'],
  ])('sets inputmode for %s', (_name, extra, mode) => {
    expect(getNumberFieldProps({ ...en, value: null, ...extra }).input.inputmode).toBe(mode);
  });
});

describe('getNumberFieldProps steppers', () => {
  it('are buttons out of the tab order, named by the labels', () => {
    const { increment, decrement } = getNumberFieldProps({ ...en, value: 1 });
    expect(increment).toEqual({
      class: 'cck-number-field__increment',
      type: 'button',
      tabindex: -1,
      'aria-label': 'Increase',
      disabled: undefined,
      'data-disabled': undefined,
    });
    expect(decrement).toMatchObject({ class: 'cck-number-field__decrement', 'aria-label': 'Decrease' });
    expect(numberFieldLabels).toEqual({ increment: 'Increase', decrement: 'Decrease' });
  });

  it('takes the labels per key and keeps the default of a key left out', () => {
    const { increment, decrement } = getNumberFieldProps({
      ...en,
      value: 1,
      labels: { increment: 'Mehr' },
    });
    expect(increment['aria-label']).toBe('Mehr');
    expect(decrement['aria-label']).toBe('Decrease');
  });

  it.each([
    ['at max', { value: 10, max: 10 }, { increment: true, decrement: false }],
    ['at min', { value: 0, min: 0 }, { increment: false, decrement: true }],
    ['null', { value: null, min: 0, max: 10 }, { increment: false, decrement: false }],
    ['disabled field', { value: 5, disabled: true }, { increment: true, decrement: true }],
    ['read-only field', { value: 5, readOnly: true }, { increment: true, decrement: true }],
    ['own disabled', { value: 5, incrementDisabled: true }, { increment: true, decrement: false }],
    ['own decrement disabled', { value: 5, decrementDisabled: true }, { increment: false, decrement: true }],
  ])('are disabled for %s', (_name, props, expected) => {
    const { increment, decrement } = getNumberFieldProps({ ...en, ...props });
    const state = (part: typeof increment): boolean => part.disabled === true && part['data-disabled'] === '';
    expect({ increment: state(increment), decrement: state(decrement) }).toEqual(expected);
    for (const part of [increment, decrement]) expect(part.disabled === true).toBe(part['data-disabled'] === '');
  });

  it('are disabled by a disabled FormField as well', () => {
    const { increment, stepLocked } = getNumberFieldProps({ ...en, value: 1 }, { state: { disabled: true } });
    expect(increment.disabled).toBe(true);
    expect(stepLocked).toBe(true);
  });
});

describe('getNumberFieldProps hidden input and control', () => {
  it('carries the raw number, or an empty text, with the name and facts', () => {
    expect(
      getNumberFieldProps({
        ...en,
        value: 1234.5,
        name: 'quantity',
        required: true,
        formatOptions: { style: 'currency', currency: 'EUR' },
      }).formInput,
    ).toEqual({ name: 'quantity', disabled: undefined, required: true, values: ['1234.5'] });
    expect(getNumberFieldProps({ ...en, value: null, name: 'q', disabled: true }).formInput).toMatchObject({
      name: 'q',
      disabled: true,
      values: [''],
    });
  });

  it('reports its id and facts to the field', () => {
    const { control } = getNumberFieldProps({ ...en, value: 1, required: true }, { ids });
    expect(control).toMatchObject({ id: ids.control, required: true, filled: true });
  });
});
