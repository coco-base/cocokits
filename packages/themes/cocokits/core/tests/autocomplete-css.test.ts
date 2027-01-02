import { describe, expect, it } from 'vitest';
import { declarationsInList, declarationsOf, read, sizeTokenOf, structureTokenOf, tokensCss } from './css-test-helpers';

const css = read('dist', 'components', 'autocomplete.css');
const sheet = read('dist', 'styles.css');
/** Written by the list's own keyframes, or documented for the author to set: read, but no token. */
const NOT_TOKENS = [
  '--cck-autocomplete-content-max-height',
  '--cck-autocomplete-slide-x',
  '--cck-autocomplete-slide-y',
];

describe('autocomplete output', () => {
  it('puts the rules inside @layer cocokits and into the whole theme', () => {
    expect(css.replace(/^@property --side-offset \{[^}]*\}\n/, '').startsWith('@layer cocokits {')).toBe(true);
    expect(sheet).toContain('.cck-autocomplete__content {');
    expect(sheet).toContain('.cck-autocomplete__input {');
  });

  it('reads only --cck-autocomplete-* tokens, each defined in dist/tokens.css', () => {
    const names = [...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]))];
    const own = names.filter((name) => name.startsWith('--cck-autocomplete-'));
    expect(own.length).toBeGreaterThan(40);
    const foreign = names.filter((name) => !name.startsWith('--cck-autocomplete-') && !name.startsWith('--_'));
    // The entry also holds the SvgIcon rules, which the icons of the clear button and the options need.
    expect(foreign.sort()).toEqual([
      '--anchor-width',
      '--available-height',
      '--cck-svg-icon-color',
      '--cck-svg-icon-size',
      '--transform-origin',
    ]);
    const undefinedTokens = own.filter((name) => !tokensCss.includes(`${name}:`) && !NOT_TOKENS.includes(name));
    expect(undefinedTokens).toEqual([]);
    expect(css).not.toContain('--cck-select');
    expect(css).not.toContain('cck-select');
  });

  it('emits the size modes on the input, the other tokens on their parts and nothing on :root', () => {
    expect(tokensCss).toContain('.cck-autocomplete__input[data-size=sm] {');
    expect(tokensCss).toContain('.cck-autocomplete__input, .cck-autocomplete__input[data-size=md] {');
    expect(tokensCss).toContain('.cck-autocomplete__input[data-size=lg] {');
    expect(tokensCss).toContain('.cck-autocomplete__content {');
    const blocks = tokensCss.split('  }').filter((block) => block.includes(':root'));
    expect(blocks.join('')).not.toContain('--cck-autocomplete-');
  });

  it('gives the input the same height, padding and text per size as the Input', () => {
    for (const mode of ['sm', 'md', 'lg']) {
      for (const name of ['height', 'padding-inline', 'font-size', 'line-height']) {
        expect(sizeTokenOf('.cck-autocomplete__input', mode, `autocomplete-input-${name}`)).toBe(
          sizeTokenOf('.cck-input', mode, `input-${name}`),
        );
      }
    }
  });

  it('gives the input the box values of the Input', () => {
    for (const name of ['radius', 'border-width', 'border-color', 'bg', 'shadow', 'focus-color', 'disabled-opacity']) {
      expect(structureTokenOf('.cck-autocomplete__input', `autocomplete-input-${name}`)).toBe(
        structureTokenOf('.cck-input', `input-${name}`),
      );
    }
  });

  it('draws a standalone input as the Input box and a borderless input in a Form field', () => {
    const own = declarationsOf(css, '.cck-autocomplete__input') ?? '';
    for (const line of [
      'min-block-size: var(--cck-autocomplete-input-height)',
      'padding-inline: var(--cck-autocomplete-input-padding-inline)',
      'border: var(--cck-autocomplete-input-border-width) solid var(--cck-autocomplete-input-border-color)',
      'border-radius: var(--cck-autocomplete-input-radius)',
      'font-size: var(--cck-autocomplete-input-font-size)',
    ]) {
      expect(own).toContain(line);
    }
    const inField = declarationsOf(css, '.cck-form-field__input-wrapper > .cck-autocomplete__input') ?? '';
    expect(inField).toContain('border: 0');
    expect(inField).toContain('background-color: transparent');
    expect(inField).toContain('box-shadow: none');
  });

  it('shows the focus as a border and a halo, and states with the facts the input renders', () => {
    const focus = declarationsOf(css, '.cck-autocomplete__input:focus-visible') ?? '';
    expect(focus).toContain('outline: none');
    expect(focus).toContain('border-color: var(--_focus)');
    expect(css).toContain('.cck-autocomplete__input:where([data-invalid])');
    expect(css).toContain('.cck-autocomplete__input:where([data-readonly])');
    expect(css).toContain('.cck-autocomplete__input:where([data-disabled], :disabled)');
  });

  it('draws the clear button as the Chip remove look, at least 24 by 24 px, hidden when hidden', () => {
    const clear = declarationsOf(css, '.cck-autocomplete__clear') ?? '';
    expect(clear).toContain('inline-size: var(--cck-autocomplete-clear-size)');
    expect(clear).toContain('block-size: var(--cck-autocomplete-clear-size)');
    expect(clear).toContain('border-radius: 50%');
    expect(structureTokenOf('.cck-autocomplete__clear', 'autocomplete-clear-size')).toBe('var(--cck-size-24)');
    expect(css).toMatch(/\.cck-autocomplete__clear\[hidden\]\s*\{\s*display: none/);
    expect(css).toContain('.cck-autocomplete__clear:hover');
    expect(css).toContain('.cck-autocomplete__clear:focus-visible');
  });

  it('includes the list rules of the option list for the autocomplete block', () => {
    const content = declarationsOf(css, '.cck-autocomplete__content') ?? '';
    expect(content).toContain('--side-offset: var(--cck-autocomplete-content-side-offset)');
    expect(content).toContain('scroll-padding-block: var(--cck-autocomplete-content-padding)');
    expect(content).toContain(
      'max-block-size: min(var(--cck-autocomplete-content-max-height, 220px), var(--available-height, 100vh))',
    );
    expect(tokensCss).not.toContain('--cck-autocomplete-content-max-height:');
    expect(declarationsOf(css, '.cck-autocomplete__option')).toContain(
      'min-block-size: var(--cck-autocomplete-option-min-height)',
    );
    for (const selector of [
      '.cck-autocomplete__option-indicator',
      '.cck-autocomplete__option-group-label',
      '.cck-autocomplete__separator',
      '.cck-autocomplete__empty',
      '.cck-autocomplete__option-leading',
      '.cck-autocomplete__option-description',
    ]) {
      expect(declarationsInList(css, selector) ?? declarationsOf(css, selector)).toBeDefined();
    }
    expect(css).toContain('@keyframes cck-autocomplete-in');
    expect(css).toContain('@keyframes cck-autocomplete-out');
  });

  it('keeps every option at least 24 px high', () => {
    const height = structureTokenOf('.cck-autocomplete__content', 'autocomplete-option-min-height');
    expect(height).toBe('var(--cck-control-sm)');
  });

  it('has no search, header, footer or count rules, which the Autocomplete has no part for', () => {
    expect(css).not.toMatch(/__(header|footer|search|count)/);
  });

  it('uses system colors in forced colors and runs no motion under reduced motion', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    for (const color of ['Highlight', 'HighlightText', 'CanvasText', 'GrayText', 'Canvas']) {
      expect(forced).toContain(color);
    }
    expect(forced).toContain('.cck-autocomplete__input:focus-visible');
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
  });

  it('restates [hidden] on the boxes it sets to display', () => {
    expect(css).toMatch(/\.cck-autocomplete__content\[hidden\]\s*\{\s*display: none/);
    expect(css).toMatch(/\.cck-autocomplete__option\[hidden\]\s*\{\s*display: none/);
  });
});
