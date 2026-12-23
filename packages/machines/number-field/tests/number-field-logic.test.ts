import { describe, expect, it } from 'vitest';
import {
  applyNumberFieldEdit,
  applyNumberFieldKeyAction,
  canStepNumberField,
  commitNumberFieldText,
  getNumberFieldInputMode,
  getNumberFieldKeyAction,
  isNumberFieldEditAllowed,
  isNumberFieldOutOfRange,
  numberFieldKeymap,
  numberFieldMeta,
  stepNumberFieldValue,
  toNumberFieldFormValue,
  type NumberFieldKeyEvent,
  type NumberFieldRules,
  type NumberFieldSteps,
} from '../index';

const en: NumberFieldRules = { locale: 'en-US' };

describe('commitNumberFieldText', () => {
  it.each<[string, string, number | null, NumberFieldRules, number | null, string, boolean]>([
    ['unchanged text', '5', 5, en, 5, '5', false],
    ['unchanged empty text', '', null, en, null, '', false],
    ['empty text', '', 5, en, null, '', true],
    ['white space', '   ', 5, en, null, '', true],
    ['white space on null', ' ', null, en, null, '', false],
    ['a lone minus keeps the value', '-', 5, en, 5, '5', false],
    ['a number', '12', null, en, 12, '12', true],
    ['the same number typed another way', '5.0', 5, en, 5, '5', false],
    ['rounds to the shown digits', '1.23456', null, en, 1.235, '1.235', true],
    ['clamps above max', '500', 3, { ...en, max: 100 }, 100, '100', true],
    ['clamps below min', '-5', 3, { ...en, min: 0 }, 0, '0', true],
    ['a clamp that lands on the value changes nothing', '500', 100, { ...en, max: 100 }, 100, '100', false],
    ['de-DE group and decimal separators', '1.234,5', null, { locale: 'de-DE' }, 1234.5, '1.234,5', true],
    ['fa-IR digits', '۱۲۳', null, { locale: 'fa-IR' }, 123, '۱۲۳', true],
    [
      'a currency price',
      '1234.5',
      null,
      { locale: 'en-US', formatOptions: { style: 'currency', currency: 'EUR' } },
      1234.5,
      '€1,234.50',
      true,
    ],
    [
      'percent gives the fraction',
      '50%',
      null,
      { locale: 'en-US', formatOptions: { style: 'percent' } },
      0.5,
      '50%',
      true,
    ],
    [
      'a limit with more digits than shown stores the limit',
      '2',
      null,
      { ...en, max: 1.23456 },
      1.23456,
      '1.235',
      true,
    ],
    ['limit boundary: below', '1', null, { ...en, min: 1.2341, max: 1.2345 }, 1.2341, '1.234', true],
    ['limit boundary: inside', '1.234', null, { ...en, min: 1.2341, max: 1.2345 }, 1.2341, '1.234', true],
    ['limit boundary: above', '2', null, { ...en, min: 1.2341, max: 1.2345 }, 1.2345, '1.235', true],
  ])('%s', (_name, text, value, rules, expectedValue, expectedText, changed) => {
    expect(commitNumberFieldText(text, value, rules)).toEqual({ value: expectedValue, text: expectedText, changed });
  });

  it('shows the value text again after text with no number', () => {
    expect(commitNumberFieldText('abc', 1234.5, en)).toEqual({ value: 1234.5, text: '1,234.5', changed: false });
  });

  it('leaves an outside value that is out of range as it is when the text is unchanged', () => {
    expect(commitNumberFieldText('500', 500, { ...en, max: 100 })).toEqual({ value: 500, text: '500', changed: false });
  });
});

describe('stepNumberFieldValue', () => {
  const steps = (rules: NumberFieldRules & NumberFieldSteps = en): NumberFieldRules & NumberFieldSteps => rules;

  it.each<
    [
      string,
      number | null,
      'increment' | 'decrement',
      'step' | 'largeStep',
      NumberFieldRules & NumberFieldSteps,
      number,
    ]
  >([
    ['up', 5, 'increment', 'step', steps(), 6],
    ['down', 5, 'decrement', 'step', steps(), 4],
    ['large step defaults to ten times the step', 5, 'increment', 'largeStep', steps(), 15],
    ['large step', 5, 'decrement', 'largeStep', steps({ ...en, step: 0.5, largeStep: 2 }), 3],
    ['no snapping: 3 plus 5', 3, 'increment', 'step', steps({ ...en, step: 5 }), 8],
    [
      'float noise: 0.1 + 0.2',
      0.1,
      'increment',
      'step',
      steps({ ...en, step: 0.2, formatOptions: { maximumFractionDigits: 2 } }),
      0.3,
    ],
    ['from null goes to 0', null, 'increment', 'step', steps(), 0],
    ['from null goes to 0 down as well', null, 'decrement', 'step', steps(), 0],
    ['from null goes to min', null, 'decrement', 'step', steps({ ...en, min: 3 }), 3],
    ['from null is clamped', null, 'increment', 'step', steps({ ...en, max: -2 }), -2],
    ['stops at max', 9.5, 'increment', 'step', steps({ ...en, max: 10 }), 10],
    ['stops at min', 0.5, 'decrement', 'step', steps({ ...en, min: 0 }), 0],
    ['at the limit stays', 10, 'increment', 'step', steps({ ...en, max: 10 }), 10],
    [
      'a limit with more digits than shown is stored as given',
      1.2,
      'increment',
      'step',
      steps({ ...en, max: 1.23456 }),
      1.23456,
    ],
    ['an outside value above max steps down to the limit', 500, 'decrement', 'step', steps({ ...en, max: 100 }), 100],
  ])('%s', (_name, value, direction, size, rules, expected) => {
    expect(stepNumberFieldValue(value, direction, size, rules)).toBe(expected);
  });

  it('counts 0.1, 0.2, 0.3 with step 0.1', () => {
    const rules = { ...en, step: 0.1 };
    const first = stepNumberFieldValue(0, 'increment', 'step', rules);
    const second = stepNumberFieldValue(first, 'increment', 'step', rules);
    const third = stepNumberFieldValue(second, 'increment', 'step', rules);
    expect([first, second, third]).toEqual([0.1, 0.2, 0.3]);
  });

  it('steps a percent by a fraction', () => {
    const rules = { locale: 'en-US', formatOptions: { style: 'percent' as const }, step: 0.01 };
    expect(stepNumberFieldValue(0.5, 'increment', 'step', rules)).toBe(0.51);
  });

  it('keeps the stored number inside the range after every step', () => {
    const rules = { ...en, min: 1.2341, max: 1.2345, step: 0.5 };
    for (const direction of ['increment', 'decrement'] as const) {
      const next = stepNumberFieldValue(1.234, direction, 'step', rules);
      expect(next).toBeGreaterThanOrEqual(1.2341);
      expect(next).toBeLessThanOrEqual(1.2345);
    }
  });
});

describe('canStepNumberField and isNumberFieldOutOfRange', () => {
  it.each([
    [null, 'increment', { min: 0, max: 1 }, true],
    [null, 'decrement', { min: 0, max: 1 }, true],
    [1, 'increment', { max: 1 }, false],
    [1, 'decrement', { max: 1 }, true],
    [0, 'decrement', { min: 0 }, false],
    [5, 'increment', { max: 1 }, false],
    [0, 'increment', { max: 1 }, true],
  ] as const)('value %s %s with %j gives %s', (value, direction, limits, expected) => {
    expect(canStepNumberField(value, direction, limits)).toBe(expected);
  });

  it('knows an out-of-range value', () => {
    expect(isNumberFieldOutOfRange(null, { max: 1 })).toBe(false);
    expect(isNumberFieldOutOfRange(2, { max: 1 })).toBe(true);
    expect(isNumberFieldOutOfRange(-1, { min: 0 })).toBe(true);
    expect(isNumberFieldOutOfRange(1, { min: 0, max: 1 })).toBe(false);
  });
});

describe('typing filter', () => {
  const edit = (nextText: string, inputType = 'insertText', isComposing = false) => ({
    nextText,
    inputType,
    isComposing,
  });

  it.each([
    ['digits', '12', true],
    ['a letter', '12a', false],
    ['a second decimal separator', '1.2.', false],
    ['a trailing decimal separator', '12.', true],
    ['a lone minus with no min', '-', true],
  ])('en-US %s', (_name, text, allowed) => {
    expect(isNumberFieldEditAllowed(edit(text), en)).toBe(allowed);
  });

  it('refuses a lone minus when min is 0 or more', () => {
    expect(isNumberFieldEditAllowed(edit('-'), { ...en, min: 0 })).toBe(false);
    expect(isNumberFieldEditAllowed(edit('-'), { ...en, min: -5 })).toBe(true);
  });

  it('never refuses a deletion', () => {
    expect(isNumberFieldEditAllowed(edit('1a', 'deleteContentBackward'), en)).toBe(true);
  });

  it('lets composition input through', () => {
    expect(isNumberFieldEditAllowed(edit('x', 'insertCompositionText'), en)).toBe(true);
    expect(isNumberFieldEditAllowed(edit('x', 'insertText', true), en)).toBe(true);
  });

  it('accepts the digits of the locale', () => {
    expect(isNumberFieldEditAllowed(edit('۱۲'), { locale: 'fa-IR' })).toBe(true);
  });

  it('accepts the group and decimal separators of the locale', () => {
    expect(isNumberFieldEditAllowed(edit('1.234,5'), { locale: 'de-DE' })).toBe(true);
    expect(isNumberFieldEditAllowed(edit('1,234.50'), en)).toBe(true);
  });

  it('applies an edit to the selection', () => {
    expect(applyNumberFieldEdit('12345', 1, 3, 'x')).toBe('1x45');
    expect(applyNumberFieldEdit('12345', 2, 2, '')).toBe('12345');
    expect(applyNumberFieldEdit('12345', 1, 3, '')).toBe('145');
  });
});

describe('keyboard', () => {
  const key = (name: string, extra: Partial<NumberFieldKeyEvent> = {}): NumberFieldKeyEvent => ({
    key: name,
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    ...extra,
  });
  const limits = { min: 0, max: 10 };

  it.each([
    ['ArrowUp', {}, { type: 'step', direction: 'increment', size: 'step' }],
    ['ArrowDown', {}, { type: 'step', direction: 'decrement', size: 'step' }],
    ['ArrowUp', { shiftKey: true }, { type: 'step', direction: 'increment', size: 'largeStep' }],
    ['ArrowDown', { shiftKey: true }, { type: 'step', direction: 'decrement', size: 'largeStep' }],
    ['PageUp', {}, { type: 'step', direction: 'increment', size: 'largeStep' }],
    ['PageDown', {}, { type: 'step', direction: 'decrement', size: 'largeStep' }],
    ['Home', {}, { type: 'limit', limit: 'min' }],
    ['End', {}, { type: 'limit', limit: 'max' }],
    ['Enter', {}, { type: 'commit' }],
  ])('%s %j', (name, extra, action) => {
    expect(getNumberFieldKeyAction(key(name, extra), limits)).toEqual(action);
  });

  it.each([
    ['Home', {}, { max: 10 }],
    ['End', {}, { min: 0 }],
    ['Home', {}, {}],
    ['a', {}, limits],
    ['ArrowUp', { ctrlKey: true }, limits],
    ['ArrowUp', { altKey: true }, limits],
    ['ArrowUp', { metaKey: true }, limits],
    ['ArrowUp', { isComposing: true }, limits],
    ['ArrowUp', { keyCode: 229 }, limits],
    ['Home', { shiftKey: true }, limits],
  ])('leaves %s %j to the browser', (name, extra, rules) => {
    expect(getNumberFieldKeyAction(key(name, extra), rules)).toBeNull();
  });

  it('applies a step action and a limit action', () => {
    const rules = { ...en, min: 0, max: 1.23456 };
    expect(applyNumberFieldKeyAction({ type: 'step', direction: 'increment', size: 'step' }, 1.2, rules)).toBe(1.23456);
    expect(applyNumberFieldKeyAction({ type: 'limit', limit: 'max' }, 0, rules)).toBe(1.23456);
    expect(applyNumberFieldKeyAction({ type: 'limit', limit: 'min' }, 3, rules)).toBe(0);
  });

  // Spec Keyboard: "Home / End, limit not set: Native caret move".
  it.each<['min' | 'max', number | null]>([
    ['min', 7],
    ['min', null],
    ['max', 7],
    ['max', null],
  ])('a limit action (%s not set) leaves %s unchanged', (limit, value) => {
    expect(applyNumberFieldKeyAction({ type: 'limit', limit }, value, en)).toBe(value);
  });

  it('agrees with the meta keyboard table in both directions', () => {
    const nativeRows = ['Text editing keys, paste', 'Tab / Shift+Tab'];
    const metaKeys = new Set(numberFieldMeta.keyboard.map((row) => row.key));
    for (const row of numberFieldKeymap) expect(metaKeys).toContain(row.metaKey);
    const mapped = new Set(numberFieldKeymap.map((row) => row.metaKey));
    for (const row of numberFieldMeta.keyboard) {
      if (nativeRows.includes(row.key) || row.action.startsWith('Native')) continue;
      expect(mapped).toContain(row.key);
    }
  });
});

describe('getNumberFieldInputMode', () => {
  it.each<[string, NumberFieldRules, string]>([
    ['no min', en, 'text'],
    ['negative min', { ...en, min: -5 }, 'text'],
    ['min 0 and no fraction digits', { ...en, min: 0, formatOptions: { maximumFractionDigits: 0 } }, 'numeric'],
    ['min 0 and default digits', { ...en, min: 0 }, 'decimal'],
    ['min 1 and a currency', { ...en, min: 1, formatOptions: { style: 'currency', currency: 'EUR' } }, 'decimal'],
    ['min 0 and a percent', { ...en, min: 0, formatOptions: { style: 'percent' } }, 'numeric'],
  ])('%s gives %s', (_name, rules, mode) => {
    expect(getNumberFieldInputMode(rules)).toBe(mode);
  });
});

describe('toNumberFieldFormValue', () => {
  it('is the raw number as text, or empty', () => {
    expect(toNumberFieldFormValue(1234.5)).toBe('1234.5');
    expect(toNumberFieldFormValue(0)).toBe('0');
    expect(toNumberFieldFormValue(null)).toBe('');
  });
});
