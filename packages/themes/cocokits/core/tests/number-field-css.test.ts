import { describe, expect, it } from 'vitest';
import { cocokitsThemeConfig, optionParents } from '../src/index';
import {
  declarationsInList,
  declarationsOf,
  read,
  ref,
  sizePx,
  sizeTokenOf,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

const css = read('dist', 'components', 'number-field.css');
const scss = read('src', 'styles', 'components', '_number-field.scss');
const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
const ROOT = '.cck-number-field';
const INPUT = '.cck-number-field__input';
const STEPPERS = ['.cck-number-field__increment', '.cck-number-field__decrement'];
const FOCUS = `:has(> ${INPUT}:focus-visible)`;
const DISABLED = `:where([data-disabled], :has(> ${INPUT}:disabled))`;
const INVALID = ':where([data-invalid]):where([data-touched], [data-submitted])';
const IN_FIELD = `.cck-form-field__input-wrapper > ${ROOT}`;

interface TokenFile {
  collections: { name: string; tokens: { name: string; valuesByMode: Record<string, unknown> }[] }[];
}
const tokenFile = (name: string): TokenFile => JSON.parse(read('src', 'tokens', `${name}.tokens.json`)) as TokenFile;
const valueOf = (file: TokenFile, collection: string, token: string): unknown =>
  file.collections.find((c) => c.name === collection)?.tokens.find((t) => t.name === token)?.valuesByMode;

describe('number field output', () => {
  it('puts the rules inside @layer cocokits and into the whole theme', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain(`${ROOT} {`);
  });

  it('emits the tokens on the component class and never on :root', () => {
    expect(tokensCss).toContain(`${ROOT} {`);
    const blocks = tokensCss.split('  }').filter((block) => block.includes(':root'));
    expect(blocks.join('')).not.toContain('--cck-number-field-');
  });

  it('has the size option on the root, sm, md and lg, default md, inherited from the Form field', () => {
    const { size } = cocokitsThemeConfig.components['number-field'];
    expect(size.attrName).toBe('size');
    expect(size.values).toEqual(['sm', 'md', 'lg']);
    expect(size.default).toBe('md');
    expect(size.partNames).toEqual(['root']);
    expect(Object.keys(cocokitsThemeConfig.components['number-field'])).toEqual(['size', 'stepperLayout']);
    expect(optionParents['number-field']).toEqual({ size: ['form-field'] });
  });
});

describe('number field tokens', () => {
  const own = tokenFile('number-field');
  const input = tokenFile('input');

  it.each([
    'text-color',
    'placeholder-color',
    'radius',
    'border-width',
    'border-color',
    'hover-border-color',
    'invalid-border-color',
    'bg',
    'readonly-bg',
    'shadow',
    'focus-color',
    'focus-ring-width',
    'focus-ring-mix',
    'disabled-opacity',
  ])('points the box key %s at the same base token as the Input', (key) => {
    const mine = valueOf(own, 'Number Field / Structure', key);
    expect(mine).toBeDefined();
    expect(mine).toEqual(valueOf(input, 'Input / Structure', key));
  });

  it.each(['height', 'padding-inline', 'font-family', 'font-size', 'line-height', 'letter-spacing'])(
    'gives the size key %s the same base token as the Input in every size',
    (key) => {
      const mine = valueOf(own, 'Number Field / Size', key);
      expect(mine).toBeDefined();
      expect(mine).toEqual(valueOf(input, 'Input / Size', key));
    },
  );

  it.each([
    ['sm', 'size-16'],
    ['md', 'size-16'],
    ['lg', 'size-20'],
  ])('size %s: the stepper icon is %s', (mode, icon) => {
    expect(sizeTokenOf(ROOT, mode, 'number-field-stepper-icon-size')).toBe(ref(icon));
  });

  it('colors the stepper icon text/3, its hover icon text/1, the hover fill surface/2 and the press fill surface/3', () => {
    expect(structureTokenOf(ROOT, 'number-field-stepper-icon-color')).toBe(ref('text-3'));
    expect(structureTokenOf(ROOT, 'number-field-stepper-hover-icon-color')).toBe(ref('text-1'));
    expect(structureTokenOf(ROOT, 'number-field-stepper-hover-bg')).toBe(ref('surface-2'));
    expect(structureTokenOf(ROOT, 'number-field-stepper-pressed-bg')).toBe(ref('surface-3'));
    expect(structureTokenOf(ROOT, 'number-field-stepper-disabled-opacity')).toBe(ref('opacity-50'));
  });

  it('keeps every value an alias', () => {
    for (const collection of own.collections)
      for (const token of collection.tokens)
        for (const value of Object.values(token.valuesByMode))
          expect(String(value), `${collection.name}#${token.name}`).toMatch(/^\{[^{}#]+#[^{}]+\}$/);
  });
});

describe('standalone number field box', () => {
  it('draws the box of the Input on the root: an inline row clipped to the radius', () => {
    const rule = declarationsOf(css, ROOT) ?? '';
    for (const line of [
      'display: inline-flex',
      'overflow: hidden',
      'min-block-size: var(--cck-number-field-height)',
      'max-inline-size: 100%',
      'border: var(--cck-number-field-border-width) solid var(--cck-number-field-border-color)',
      'border-radius: var(--cck-number-field-radius)',
      'background-color: var(--cck-number-field-bg)',
      'box-shadow: var(--cck-number-field-shadow)',
      'color: var(--cck-number-field-text-color)',
    ]) {
      expect(rule).toContain(line);
    }
    expect(declarationsOf(css, `${ROOT}[hidden]`)).toContain('display: none');
    for (const stepper of STEPPERS)
      expect(declarationsInList(css, `${stepper}[hidden]`), stepper).toContain('display: none');
  });

  it('shows the hover on the border, read-only on the fill and disabled as the resting border, faded', () => {
    expect(declarationsOf(css, `${ROOT}:where(:hover)`)).toContain(
      'border-color: var(--cck-number-field-hover-border-color)',
    );
    expect(declarationsOf(css, `${ROOT}:where([data-readonly])`)).toContain(
      'background-color: var(--cck-number-field-readonly-bg)',
    );
    const disabled = declarationsOf(css, `${ROOT}${DISABLED}`) ?? '';
    expect(disabled).toContain('border-color: var(--cck-number-field-border-color)');
    expect(disabled).toContain('opacity: var(--cck-number-field-disabled-opacity)');
    expect(css.indexOf(`${ROOT}${DISABLED} {`)).toBeGreaterThan(css.indexOf(`${ROOT}${INVALID} {`));
    expect(css.indexOf(`${ROOT}${DISABLED} {`)).toBeGreaterThan(css.indexOf(`${ROOT}:where(:hover) {`));
  });

  it('shows the invalid border only when touched or submitted, and no rule colors it on [data-invalid] alone', () => {
    const invalid = declarationsOf(css, `${ROOT}${INVALID}`) ?? '';
    expect(invalid).toContain('border-color: var(--cck-number-field-invalid-border-color)');
    expect(invalid).toContain('--_focus: var(--cck-number-field-invalid-border-color)');
    expect(css).not.toMatch(/\[data-invalid\]\s*\{/);
    expect(css).not.toMatch(/\[data-invalid\]:where\(:hover\)/);
    expect(scss).not.toMatch(/\[data-invalid\]\s*\{/);
  });

  it('keeps the states at the specificity of the base rule', () => {
    expect(css).not.toMatch(/\.cck-number-field\[data-(?!size)/);
  });

  it('shows the focus on the box while the input has the focus: the focus border and a halo', () => {
    const rule = declarationsOf(css, `${ROOT}${FOCUS}`) ?? '';
    expect(rule).toContain('border-color: var(--_focus)');
    expect(rule).toContain(
      'box-shadow: 0 0 0 var(--cck-number-field-focus-ring-width) color-mix(in srgb, var(--_focus) var(--cck-number-field-focus-ring-mix), transparent)',
    );
    expect(declarationsOf(css, ROOT)).toContain('--_focus: var(--cck-number-field-focus-color)');
  });

  it('has a forced-colors block: CanvasText border, dashed read-only, GrayText disabled, a Highlight outline', () => {
    expect(forced).toContain(ROOT);
    expect(declarationsOf(forced, ROOT)).toContain('border-color: CanvasText');
    expect(declarationsOf(forced, `${ROOT}:where([data-readonly])`)).toContain('border-style: dashed');
    expect(declarationsOf(forced, `${ROOT}${DISABLED}`)).toContain('GrayText');
    expect(declarationsOf(forced, `${ROOT}${FOCUS}`)).toContain(
      'outline: var(--cck-number-field-focus-ring-width) solid Highlight',
    );
  });
});

describe('number field input', () => {
  it('fills the row with no box of its own and shows tabular numbers', () => {
    const rule = declarationsOf(css, INPUT) ?? '';
    for (const line of [
      'flex: 1',
      // The percentage width keeps the input's own width out of the minimum width a flex parent of the field sees.
      'inline-size: 100%',
      'min-inline-size: 0',
      'padding-inline: var(--cck-number-field-padding-inline)',
      'border: 0',
      'outline: none',
      'background-color: transparent',
      'font-variant-numeric: tabular-nums',
    ]) {
      expect(rule).toContain(line);
    }
    expect(declarationsOf(css, `${INPUT}::placeholder`)).toContain('color: var(--cck-number-field-placeholder-color)');
  });
});

describe('number field steppers', () => {
  it('are squares as high as the inside of the box, transparent, with no radius or border', () => {
    expect(declarationsOf(css, ROOT)).toContain(
      '--_stepper: calc(var(--cck-number-field-height) - 2 * var(--cck-number-field-border-width))',
    );
    for (const stepper of STEPPERS) {
      const rule = declarationsInList(css, stepper) ?? '';
      for (const line of [
        'inline-size: auto',
        'min-inline-size: var(--_stepper)',
        'padding-inline: calc((var(--_stepper) - var(--cck-number-field-stepper-icon-size)) / 2)',
        'block-size: var(--_stepper)',
        'background-color: transparent',
        'border: 0',
        'border-radius: 0',
        'color: var(--cck-number-field-stepper-icon-color)',
        'font: inherit',
        'letter-spacing: inherit',
        'user-select: none',
        'touch-action: manipulation',
      ]) {
        expect(rule, stepper).toContain(line);
      }
    }
  });

  it('size only the icon with the icon size, so own text keeps the font of the field', () => {
    for (const stepper of STEPPERS) {
      expect(declarationsInList(css, `${stepper} > .cck-svg-icon:not([data-size])`), stepper).toContain(
        'font-size: var(--cck-number-field-stepper-icon-size)',
      );
      expect(declarationsInList(css, stepper), stepper).not.toContain('font-size');
    }
  });

  it('are above 24 CSS px at the smallest size, in the most compact density, in the split layout', () => {
    const smallest = Math.min(
      ...[...tokensCss.matchAll(/--cck-control-sm: (var\(--cck-size-\d+\));/g)].map((match) => sizePx(match[1])),
    );
    expect(structureTokenOf(ROOT, 'number-field-border-width')).toBe(ref('border-width-1'));
    expect(smallest - 2).toBeGreaterThan(24);
  });

  it.each(STEPPERS)('%s fills on hover and press and shows none of it when disabled', (stepper) => {
    const hover = declarationsInList(css, `${stepper}:where(:hover)`) ?? '';
    expect(hover).toContain('background-color: var(--cck-number-field-stepper-hover-bg)');
    expect(hover).toContain('color: var(--cck-number-field-stepper-hover-icon-color)');
    expect(declarationsInList(css, `${stepper}:where(:active)`)).toContain(
      'background-color: var(--cck-number-field-stepper-pressed-bg)',
    );
    const disabled = declarationsInList(css, `${stepper}:where([data-disabled], :disabled)`) ?? '';
    expect(disabled).toContain('opacity: var(--cck-number-field-stepper-disabled-opacity)');
    expect(disabled).toContain('background-color: transparent');
    const at = (selector: string): number => css.indexOf(selector);
    expect(at(`${stepper}:where([data-disabled], :disabled)`)).toBeGreaterThan(at(`${stepper}:where(:active)`));
    expect(at(`${stepper}:where(:active)`)).toBeGreaterThan(at(`${stepper}:where(:hover)`));
  });

  it('show hover and press by a Highlight icon in forced colors', () => {
    expect(declarationsInList(forced, `${STEPPERS[0]}:where(:hover, :active)`)).toContain('color: Highlight');
    expect(declarationsInList(forced, `${STEPPERS[1]}:where([data-disabled], :disabled)`)).toContain('color: GrayText');
  });

  it('do not fade a second time inside a faded field', () => {
    const rule = declarationsInList(css, `${ROOT}${DISABLED} > ${STEPPERS[0]}`) ?? '';
    expect(rule).toContain('opacity: 1');
  });
});

describe('number field inside a Form field', () => {
  it('is borderless and transparent, fills the wrapper and takes its corners', () => {
    const rule = declarationsOf(css, IN_FIELD) ?? '';
    for (const line of [
      'flex: 1',
      'min-block-size: 0',
      'border: 0',
      'border-radius: inherit',
      'background-color: transparent',
      'box-shadow: none',
      'opacity: 1',
    ]) {
      expect(rule).toContain(line);
    }
    expect(declarationsOf(css, `${IN_FIELD}${FOCUS}`)).toContain('box-shadow: none');
    expect(declarationsOf(forced, `${IN_FIELD}${FOCUS}`)).toContain('outline: none');
  });

  it('lets the wrapper hold no inline padding or gap, so the steppers sit flush; Prefix and Suffix take the padding', () => {
    const fieldCss = read('dist', 'components', 'form-field.css');
    const box = `.cck-form-field__input-wrapper:has(> .cck-input, > .cck-textarea, > .cck-chip-list, > .cck-date-field, > .cck-date-picker, > .cck-time-field, > .cck-time-picker, > .cck-number-field, > .cck-autocomplete__input):has(> .cck-number-field)`;
    const rule = declarationsOf(fieldCss, box) ?? '';
    expect(rule).toContain('gap: 0');
    expect(rule).toContain('padding-inline: 0');
    expect(declarationsOf(fieldCss, `${box} > .cck-prefix`)).toContain(
      'padding-inline-start: var(--cck-form-field-padding-inline)',
    );
    expect(declarationsOf(fieldCss, `${box} > .cck-suffix`)).toContain(
      'padding-inline-end: var(--cck-form-field-padding-inline)',
    );
  });

  it('is part of the focus and the disabled state of the field box', () => {
    const fieldCss = read('dist', 'components', 'form-field.css');
    expect(fieldCss).toContain(`> .cck-number-field > ${INPUT}:focus-visible`);
    expect(fieldCss).toContain(`> .cck-number-field > ${INPUT}:disabled`);
  });
});

describe('number field stacked steppers', () => {
  // The build drops the quotes of the attribute value.
  const STACKED = `${ROOT}:where([data-stepper-layout=stacked])`;
  const INC = '.cck-number-field__increment';
  const DEC = '.cck-number-field__decrement';

  it('sets the stacked icon size token to 12, 12 and 14 px', () => {
    const file = tokenFile('number-field');
    expect(valueOf(file, 'Number Field / Size', 'stepper-stacked-icon-size')).toEqual({
      sm: '{Core / Size#size-12}',
      md: '{Core / Size#size-12}',
      lg: '{Core / Size#size-14}',
    });
  });

  it('turns the root into a grid of the input and one column of steppers', () => {
    const rule = declarationsOf(css, STACKED) ?? '';
    expect(rule).toContain('display: inline-grid');
    expect(rule).toContain('grid-template-columns: minmax(0, 1fr) auto');
    // Explicit rows: without them the input spans only the first row and the root is taller than the Input.
    expect(rule).toContain('grid-template-rows: repeat(2, calc(var(--_stepper) / 2))');
  });

  it('places the input across both rows, Increment over Decrement at the end', () => {
    const input = declarationsOf(css, `${STACKED} > ${INPUT}`) ?? '';
    expect(input).toContain('grid-row: 1/-1');
    expect(input).toContain('grid-column: 1');
    const inc = declarationsOf(css, `${STACKED} > ${INC}`) ?? '';
    expect(inc).toContain('grid-row: 1');
    expect(inc).toContain('grid-column: 2');
    const dec = declarationsOf(css, `${STACKED} > ${DEC}`) ?? '';
    expect(dec).toContain('grid-row: 2');
    expect(dec).toContain('grid-column: 2');
  });

  it('makes each stepper half the box high, with the stacked icon size', () => {
    // Both steppers end the one selector list of the sizing rule, after their own placement rule.
    const list = `${STACKED} > ${INC},\n  ${STACKED} > ${DEC}`;
    const rule = css.slice(css.indexOf(list)).split('}')[0];
    expect(css).toContain(list);
    expect(rule).toContain('block-size: calc(var(--_stepper) / 2)');
    const icon = declarationsInList(css, `${STACKED} > ${DEC} > .cck-svg-icon:not([data-size])`) ?? '';
    expect(icon).toContain('font-size: var(--cck-number-field-stepper-stacked-icon-size)');
    expect(rule).toContain(
      'padding-inline: calc((var(--_stepper) - var(--cck-number-field-stepper-stacked-icon-size)) / 2)',
    );
  });

  it('adds no divider and leaves the split rules alone', () => {
    const block = scss.slice(scss.indexOf("[data-stepper-layout='stacked']"), scss.indexOf('@media (forced-colors'));
    expect(block).not.toMatch(/border|outline|box-shadow/);
    for (const stepper of STEPPERS) {
      expect(declarationsInList(css, stepper)).toContain('block-size: var(--_stepper)');
    }
  });
});
