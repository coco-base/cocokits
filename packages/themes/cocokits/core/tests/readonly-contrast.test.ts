import { describe, expect, it } from 'vitest';
import { BRANDS, contrast, MODES, readTokens, resolve } from './contrast-tokens';
import { declarationsInList, declarationsOfAll, read, specificity } from './css-test-helpers';

interface Case {
  /** What the text is, in the message of a failing pair. */
  text: string;
  /** The built sheet of the block. */
  sheet: string;
  /** The token file, its collection and the prefix of its variables. */
  tokens: [file: string, collection: string, prefix: string];
  /** The token of the read-only fill and of the text on it. */
  fill: string;
  ink: string;
  /** The selector that colors the text at rest and the one that colors it on the read-only fill. */
  rest: string;
  readonly: string;
}

const field = (block: string, collection: string, rest: string, readonly: string, text = 'placeholder'): Case => ({
  text: `${block} ${text}`,
  sheet: block,
  tokens: [block === 'chip-list' ? 'chip' : block, `${collection} / Structure`, block],
  fill: 'readonly-bg',
  ink: 'readonly-placeholder-color',
  rest,
  readonly,
});
const segment = (block: string, collection: string): Case =>
  field(
    block,
    collection,
    `.cck-${block}__segment:where([data-placeholder])`,
    // At any depth: the segments of a picker sit in its field part, not directly in the root.
    `:where(.cck-${block}[data-readonly]) .cck-${block}__segment:where([data-placeholder])`,
    'empty segment',
  );
const affix = (part: string): Case => ({
  ...field(
    'form-field',
    'Form Field',
    `.cck-form-field__input-wrapper > .cck-${part}`,
    '.cck-form-field:where([data-readonly]) > .cck-form-field__wrapper > .cck-form-field__input-wrapper > :is(.cck-prefix, .cck-suffix)',
    part,
  ),
  ink: 'readonly-affix-text-color',
});

const CASES: Case[] = [
  field('input', 'Input', '.cck-input::placeholder', '.cck-input:where([data-readonly])::placeholder'),
  field('textarea', 'Textarea', '.cck-textarea::placeholder', '.cck-textarea:where([data-readonly])::placeholder'),
  {
    ...field(
      'autocomplete',
      'Autocomplete',
      '.cck-autocomplete__input::placeholder',
      '.cck-autocomplete__input:where([data-readonly])::placeholder',
    ),
    tokens: ['autocomplete', 'Autocomplete__input / Structure', 'autocomplete'],
    fill: 'input-readonly-bg',
    ink: 'input-readonly-placeholder-color',
  },
  field(
    'number-field',
    'Number Field',
    '.cck-number-field__input::placeholder',
    '.cck-number-field:where([data-readonly]) > .cck-number-field__input::placeholder',
  ),
  field(
    'chip-list',
    'Chip List',
    '.cck-chip-list__input::placeholder',
    '.cck-chip-list:where([data-readonly]) > .cck-chip-list__input::placeholder',
  ),
  field(
    'chip-list',
    'Chip List',
    '.cck-chip-list > .cck-autocomplete__input::placeholder',
    '.cck-chip-list:where([data-readonly]) > .cck-chip-list__input::placeholder',
    'placeholder in an Autocomplete',
  ),
  ...['placeholder', 'count'].map((part) =>
    field(
      'select',
      'Select',
      `.cck-select__${part}`,
      '.cck-select:where([data-readonly]) > .cck-select__trigger :is(.cck-select__placeholder, .cck-select__count)',
      part,
    ),
  ),
  segment('date-field', 'Date Field'),
  segment('time-field', 'Time Field'),
  segment('date-picker', 'Date Picker'),
  segment('time-picker', 'Time Picker'),
  field(
    'date-picker',
    'Date Picker',
    '.cck-date-picker__separator',
    '.cck-date-picker:where([data-readonly]) > .cck-date-picker__separator',
    'range separator',
  ),
  field(
    'time-picker',
    'Time Picker',
    '.cck-time-picker:where(:not([data-filled])) > .cck-time-picker__field > .cck-time-picker__segment:where([data-type=literal])',
    '.cck-time-picker:where([data-readonly]):where(:not([data-filled])) > .cck-time-picker__field > .cck-time-picker__segment:where([data-type=literal])',
    'separator of an empty time',
  ),
  affix('prefix'),
  affix('suffix'),
];

describe.each(CASES)('$text on the read-only fill (WCAG 1.4.3, 4.5:1)', (item) => {
  const css = read('dist', 'components', `${item.sheet}.css`);
  const [file, collection, prefix] = item.tokens;
  /** The `Theme / Color` key a token of the block aliases. */
  const alias = (name: string): string => {
    const token = readTokens(`${file}.tokens.json`)
      .collections.find((c) => c.name === collection)
      ?.tokens.find((t) => t.name === name);
    return /^\{(.+)\}$/.exec(String(token?.valuesByMode.Default))?.[1] ?? '';
  };

  it.each(MODES.flatMap((mode) => BRANDS.map((brand) => [brand, mode] as const)))(
    'reaches 4.5:1 with the %s brand in %s mode',
    (brand, mode) => {
      const measured = contrast(resolve(alias(item.ink), mode, brand), resolve(alias(item.fill), mode, brand));
      expect(measured, `${item.text}: ${measured.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('takes that token in a rule that wins over the color at rest', () => {
    expect(declarationsInList(css, item.readonly)).toContain(`color: var(--cck-${prefix}-${item.ink})`);
    expect(declarationsOfAll(css, item.rest)).toContain('color: ');
    const weight = (selector: string): number => {
      const [, classes, elements] = specificity(selector);
      return classes * 100 + elements;
    };
    const ahead = weight(item.readonly) - weight(item.rest);
    expect(ahead).toBeGreaterThanOrEqual(0);
    // At the same specificity the later rule wins. Forced colors draw every text in a system color, so their rules are out.
    const normal = css.replace(/^ {2}@media \(forced-colors: active\) \{[\s\S]*?^ {2}\}/gm, '');
    if (ahead === 0) expect(normal.lastIndexOf(item.readonly)).toBeGreaterThan(normal.lastIndexOf(`${item.rest} {`));
  });
});

describe('the other text on the read-only fill', () => {
  it('keeps the text of a File upload box at 4.5:1', () => {
    const tokens = readTokens('file-upload.tokens.json').collections.flatMap((c) => c.tokens);
    const value = (name: string): unknown => tokens.find((t) => t.name === name)?.valuesByMode.Default;
    expect(value('dropzone-readonly-bg')).toBe('{Theme / Color#surface/2}');
    expect(value('dropzone-text-color')).toBe('{Theme / Color#text/2}');
    for (const mode of MODES) {
      const measured = contrast(
        resolve('Theme / Color#text/2', mode, 'Neutral'),
        resolve('Theme / Color#surface/2', mode, 'Neutral'),
      );
      expect(measured, mode).toBeGreaterThanOrEqual(4.5);
    }
  });
});
