import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  declarationsOf,
  declarationsOfAll,
  outsideReducedMotion,
  read,
  reducedMotionBlocks,
  selectorsOf,
  specificity,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

interface Token {
  name: string;
  valuesByMode: Record<string, string | number>;
}
interface Collection {
  name: string;
  tokens: Token[];
}

const tokenFile = (name: string): Collection[] =>
  (
    JSON.parse(readFileSync(join(import.meta.dirname, '..', 'src', 'tokens', `${name}.tokens.json`), 'utf8')) as {
      collections: Collection[];
    }
  ).collections;
const messageDialog = tokenFile('message-dialog');
const button = tokenFile('button');
const dialog = tokenFile('dialog');
const svgIcon = tokenFile('svg-icon');
const valueOf = (collections: Collection[], collection: string, name: string, mode = 'Default'): string | number => {
  const found = collections.find((c) => c.name === collection)?.tokens.find((t) => t.name === name);
  if (!found) throw new Error(`no token ${collection}#${name}`);
  return found.valuesByMode[mode] ?? '';
};
const own = (name: string, collection = 'Message Dialog / Structure'): string | number =>
  valueOf(messageDialog, collection, name);

const css = read('dist', 'components', 'message-dialog.css');
const ACTIONS = ['cancel', 'confirm'] as const;
const HAS_RULE = '.cck-dialog__content:has(> .cck-message-dialog)';

describe('message dialog tokens', () => {
  it.each([
    ['action-height', 'Button / Size', 'height'],
    ['action-padding-inline', 'Button / Size', 'padding-inline'],
    ['action-gap', 'Button / Size', 'gap'],
    ['action-font-family', 'Button / Size', 'label-font-family'],
    ['action-font-size', 'Button / Size', 'label-font-size'],
    ['action-font-line-height', 'Button / Size', 'label-line-height'],
    ['action-font-letter-spacing', 'Button / Size', 'label-letter-spacing'],
    ['action-radius', 'Button / Structure', 'radius'],
    ['action-border-width', 'Button / Structure', 'border-width'],
    ['action-shadow', 'Button / Structure', 'shadow'],
    ['action-font-weight', 'Button / Structure', 'label-font-weight'],
    ['action-hover-mix', 'Button / Structure', 'hover-mix'],
    ['action-active-mix', 'Button / Structure', 'active-mix'],
    ['action-disabled-opacity', 'Button / Structure', 'disabled-opacity'],
    ['action-focus-color', 'Button / Structure', 'focus-color'],
    ['action-focus-width', 'Button / Structure', 'focus-width'],
    ['action-focus-offset', 'Button / Structure', 'focus-offset'],
    ['cancel-bg', 'Button / Structure', 'outline-bg'],
  ])('%s aliases the same target as the Button md token %s %s', (name, collection, buttonName) => {
    const mode = collection === 'Button / Size' ? 'md' : 'Default';
    expect(own(name)).toBe(valueOf(button, collection, buttonName, mode));
  });

  it('gives the confirm action the solid fill of the Button, from the Active Color of its own part', () => {
    const confirm = 'Message Dialog__confirm / Structure';
    expect(own('confirm-bg', confirm)).toBe(valueOf(button, 'Button / Structure', 'solid-bg'));
    expect(own('confirm-label-color', confirm)).toBe(valueOf(button, 'Button / Structure', 'solid-label-color'));
  });

  it('gives the icon the color of an SvgIcon on the plain surface', () => {
    const color = valueOf(svgIcon, 'Svg Icon / Structure', 'color');
    expect(own('icon-color', 'Message Dialog__icon / Structure')).toBe(color);
  });

  it('gives the cancel action the outline look of the Button in the brand family', () => {
    expect(own('cancel-label-color')).toBe('{Theme / Color#brand/on-container}');
    expect(own('cancel-border-color')).toBe('{Theme / Color#brand/edge}');
    expect(valueOf(button, 'Button / Structure', 'label-color')).toBe('{Theme / Active Color#on-container}');
    expect(valueOf(button, 'Button / Structure', 'border-color')).toBe('{Theme / Active Color#edge}');
  });

  it('gives the size tokens the values of the Dialog sm and the icon the SvgIcon lg size', () => {
    const size = 'Dialog__content / Size';
    expect(own('max-inline-size')).toBe(valueOf(dialog, size, 'max-inline-size', 'sm'));
    expect(own('padding')).toBe(valueOf(dialog, size, 'padding', 'sm'));
    expect(own('gap')).toBe(valueOf(dialog, size, 'gap', 'sm'));
    expect(own('icon-size')).toBe(valueOf(svgIcon, 'Svg Icon / Size', 'size', 'lg'));
  });

  it('emits the size tokens on the Dialog content that holds it, the tone tokens on the icon and the confirm part', () => {
    expect(structureTokenOf('.cck-message-dialog', 'message-dialog-gap')).toBe('var(--cck-spacing-5)');
    expect(structureTokenOf('.cck-dialog__content', 'message-dialog-padding')).toBe('var(--cck-spacing-6)');
    expect(structureTokenOf('.cck-message-dialog__icon', 'message-dialog-icon-color')).toBe('var(--cck-on-container)');
    expect(structureTokenOf('.cck-message-dialog__confirm', 'message-dialog-confirm-bg')).toBe('var(--cck-color)');
    expect(tokensCss).not.toMatch(/:root[^{}]*\{[^}]*--cck-message-dialog-/);
  });
});

describe('message dialog output', () => {
  it('puts the rules inside @layer cocokits and into the whole theme', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain('.cck-message-dialog {');
  });

  it('starts every rule with a message dialog class, except the one rule on the Dialog content', () => {
    const selectors = selectorsOf(css).filter((selector) => !selector.includes('@'));
    expect(selectors).toContain(HAS_RULE);
    for (const selector of selectors.filter((s) => s !== HAS_RULE)) {
      expect(selector, selector).toMatch(/^\.cck-message-dialog/);
      expect(selector, selector).not.toMatch(/\.cck-(?!message-dialog)/);
    }
  });

  it('draws the size of the dialog that holds it from the three size tokens', () => {
    const rule = declarationsOf(css, HAS_RULE) ?? '';
    expect(rule).toContain('max-inline-size: var(--cck-message-dialog-max-inline-size)');
    expect(rule).toContain('padding: var(--cck-message-dialog-padding)');
  });

  it('declares a stretching column with the gap token on the root', () => {
    const rule = declarationsOf(css, '.cck-message-dialog') ?? '';
    for (const line of ['display: flex', 'flex-direction: column', 'align-self: stretch']) {
      expect(rule).toContain(line);
    }
    expect(rule).toContain('gap: var(--cck-message-dialog-gap)');
  });

  it('takes the margin of the last section away with a rule that beats the one the Dialog gives a footer', () => {
    const cancel = '.cck-message-dialog > :last-child:not([hidden])';
    expect(declarationsOf(css, cancel)).toContain('margin-block: 0');
    const dialogCss = read('dist', 'components', 'dialog.css');
    const footerMargin = '.cck-dialog__footer:not(.cck-dialog__content > *)';
    expect(declarationsOf(dialogCss, footerMargin)).toContain('margin-block-start');
    // More classes, so the order in which the two stylesheets load does not matter.
    expect(specificity(cancel)[1]).toBeGreaterThan(specificity(footerMargin)[1]);
  });

  it('sizes and colors the icon from tokens', () => {
    const rule = declarationsOf(css, '.cck-message-dialog__icon') ?? '';
    expect(rule).toContain('inline-size: var(--cck-message-dialog-icon-size)');
    expect(rule).toContain('color: var(--cck-message-dialog-icon-color)');
    // A `1em` SvgIcon inherits it, so no rule selects the SvgIcon block.
    expect(rule).toContain('font-size: var(--cck-message-dialog-icon-size)');
    expect(rule).toContain('flex: none');
  });

  it('makes the field a full-width block', () => {
    const rule = declarationsOf(css, '.cck-message-dialog__field') ?? '';
    expect(rule).toContain('display: block');
    expect(rule).toContain('inline-size: 100%');
  });

  it('gives each action the Button recipe: the size, the hover and press layers, the focus ring', () => {
    const rule = declarationsOfAll(css, '.cck-message-dialog__confirm');
    expect(rule).toContain('min-block-size: var(--cck-message-dialog-action-height)');
    expect(rule).toContain('border-radius: var(--cck-message-dialog-action-radius)');
    expect(css).toContain('var(--cck-message-dialog-action-hover-mix)');
    expect(css).toContain('var(--cck-message-dialog-action-active-mix)');
    expect(css).toContain('outline: var(--cck-message-dialog-action-focus-width) solid');
    expect(declarationsOfAll(css, '.cck-message-dialog__cancel')).toContain(
      'border-color: var(--cck-message-dialog-cancel-border-color)',
    );
    expect(declarationsOfAll(css, '.cck-message-dialog__confirm')).toContain(
      '--_fill: var(--cck-message-dialog-confirm-bg)',
    );
  });

  it('styles the pending confirm by [data-pending] only, and never selects an aria attribute', () => {
    expect(css).not.toContain('[aria-');
    const pending = declarationsOfAll(css, '.cck-message-dialog__confirm[data-pending]');
    expect(pending).toContain('opacity: var(--cck-message-dialog-action-disabled-opacity)');
    expect(pending).toContain('cursor: not-allowed');
    expect(css).toContain(':hover:not([data-pending])');
  });

  it('restates [hidden] on the parts that set a display', () => {
    for (const part of ['', '__icon', '__field']) {
      expect(declarationsOf(css, `.cck-message-dialog${part}[hidden]`)).toContain('display: none');
    }
  });

  it('has forced-colors rules for the actions and no motion outside the reduced-motion block', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('border-color: ButtonText');
    expect(forced).toContain('color: GrayText');
    expect(forced).toContain('outline-color: Highlight');
    expect(reducedMotionBlocks(css).join('\n')).toContain('transition-property');
    expect(outsideReducedMotion(css)).not.toMatch(/transition/);
  });

  it('adds no rule to the Button stylesheet and names each action once', () => {
    expect(read('dist', 'components', 'button.css')).not.toContain('message-dialog');
    for (const action of ACTIONS) expect(css).toContain(`.cck-message-dialog__${action}`);
  });
});
