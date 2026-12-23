import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  declarationsOf,
  read,
  ref,
  reducedMotionBlocks,
  selectorsOf,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

const css = read('dist', 'components', 'collapsible.css');
const trigger = '.cck-collapsible__trigger:not(.cck-button, .cck-icon-button)';
const indicator = '.cck-collapsible__indicator';
const content = '.cck-collapsible__content';
/** The built sheet also holds the SvgIcon rules (own tokens, own root); the rules below are about the collapsible. */
const ownSelectors = (): string[] => selectorsOf(css).filter((selector) => !selector.startsWith('.cck-svg-icon'));
const forced = css.slice(css.indexOf('@media (forced-colors: active)'));

interface Token {
  name: string;
  valuesByMode: Record<string, string>;
}
const tokenFile = (name: string): Map<string, string> => {
  const file = join(import.meta.dirname, '..', 'src', 'tokens', `${name}.tokens.json`);
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as { collections: { name: string; tokens: Token[] }[] };
  return new Map(
    parsed.collections.flatMap((c) =>
      c.tokens.flatMap((t) =>
        Object.entries(t.valuesByMode).map(([mode, value]) => [`${c.name}#${t.name}#${mode}`, value] as const),
      ),
    ),
  );
};

describe('collapsible output', () => {
  it('puts the rules inside @layer cocokits, in its entry and in the whole theme', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain('.cck-collapsible {');
  });

  it('declares its tokens on the root class and never on :root', () => {
    expect(tokensCss).toContain('.cck-collapsible {');
    const onRoot = tokensCss
      .split('  }')
      .filter((block) => block.includes(':root'))
      .join('');
    expect(onRoot).not.toContain('--cck-collapsible-');
  });

  it('reads its own tokens, the size variable the base writes and the two properties of the root', () => {
    const names = [...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]))];
    expect(names.length).toBeGreaterThan(10);
    for (const name of names) {
      if (name === '--collapsible-content-height' || name.startsWith('--cck-svg-icon-')) continue;
      expect(name.startsWith('--cck-collapsible-'), name).toBe(true);
      expect(name.startsWith('--cck-collapsible-indicator-') || tokensCss.includes(`${name}:`), name).toBe(true);
    }
  });

  it('names only cck-collapsible classes, their attributes and the Button and Icon button of the :not() list', () => {
    for (const selector of ownSelectors()) {
      const rest = selector
        .replace(/:not\(\.cck-button, \.cck-icon-button\)/g, '')
        .replace(/\.cck-svg-icon:not\(\[data-size\]\)/g, '');
      for (const className of rest.match(/\.cck-[\w-]+/g) ?? [])
        expect(className, selector).toMatch(/^\.cck-collapsible/);
    }
    expect(css).not.toMatch(/\[aria-|\[role/);
    expect(ownSelectors().filter((selector) => selector.includes(':dir(rtl)'))).toEqual([]);
    expect(css).not.toMatch(/\.cck-collapsible--|\.is-|data-focus-visible/);
  });

  it('draws the trigger look only without cck-button and cck-icon-button', () => {
    for (const selector of ownSelectors().filter((s) => s.startsWith('.cck-collapsible__trigger')))
      expect(selector, selector).toContain(':not(.cck-button, .cck-icon-button)');
    expect(selectorsOf(css).filter((s) => s.includes('__trigger'))).not.toContain('.cck-collapsible__trigger');
  });

  it('fills its container, so opening the content never changes the width', () => {
    expect(declarationsOf(css, '.cck-collapsible')).toContain('inline-size: 100%');
  });

  it('writes the position as two properties on the root, after by default and before on the attribute', () => {
    const root = declarationsOf(css, '.cck-collapsible') ?? '';
    expect(root).toContain('--cck-collapsible-indicator-order: 0');
    expect(root).toContain('--cck-collapsible-indicator-margin-start: auto');
    const before = declarationsOf(css, '.cck-collapsible[data-toggle-position=before]') ?? '';
    expect(before).toContain('--cck-collapsible-indicator-order: -1');
    expect(before).toContain('--cck-collapsible-indicator-margin-start: 0');
    expect(declarationsOf(css, indicator)).toContain('order: var(--cck-collapsible-indicator-order)');
    expect(declarationsOf(css, `${trigger} > ${indicator}`)).toContain(
      'margin-inline-start: var(--cck-collapsible-indicator-margin-start)',
    );
  });

  it('turns the indicator 180deg when open and sizes it from the icon size token', () => {
    expect(declarationsOf(css, `${indicator}[data-state=open]`)).toContain('rotate: 180deg');
    expect(declarationsOf(css, indicator)).toContain('font-size: var(--cck-collapsible-icon-size)');
  });

  it('restates [hidden] on every part that sets a display', () => {
    for (const part of ['.cck-collapsible', trigger, indicator, content]) {
      expect(declarationsOf(css, part) ?? '', part).toMatch(/display: (block|flex|inline-flex)/);
      expect(declarationsOf(css, `${part}[hidden]`), part).toContain('display: none');
    }
  });

  it('rings the focus with :focus-visible and keeps the ring in forced colors', () => {
    expect(declarationsOf(css, `${trigger}:focus-visible`)).toContain(
      'outline: var(--cck-collapsible-focus-width) solid var(--cck-collapsible-focus-color)',
    );
    expect(declarationsOf(forced, `${trigger}:focus-visible`)).toContain('outline-color: Highlight');
    expect(forced).toContain('GrayText');
  });

  it('fades a disabled trigger and shows no hover fill', () => {
    const rule = declarationsOf(css, `${trigger}[data-disabled], ${trigger}:disabled`) ?? '';
    expect(rule).toContain('opacity: var(--cck-collapsible-disabled-opacity)');
    expect(rule).toContain('cursor: not-allowed');
    expect(css).not.toContain(':hover');
  });

  it('makes the trigger full width with wrapping text and the block padding of the tokens', () => {
    const rule = declarationsOf(css, trigger) ?? '';
    expect(rule).toContain('inline-size: 100%');
    expect(rule).toContain('padding-block: var(--cck-collapsible-trigger-padding-block)');
    expect(rule).toContain('text-align: start');
    expect(rule).not.toContain('white-space: nowrap');
    expect(rule).not.toMatch(/(^|[\s;])(min-)?block-size:/);
  });

  it('pads the content through its pseudo-elements, so the animated box has no padding', () => {
    expect(declarationsOf(css, content)).not.toMatch(/padding/);
    expect(declarationsOf(css, `${content}::before`)).toContain(
      'block-size: var(--cck-collapsible-content-padding-block-start)',
    );
    expect(declarationsOf(css, `${content}::after`)).toContain(
      'block-size: var(--cck-collapsible-content-padding-block-end)',
    );
  });

  it('animates the height over the size variable, with both ends open when the variable is unset', () => {
    const open = css.slice(
      css.indexOf('@keyframes cck-collapsible-open'),
      css.indexOf('@keyframes cck-collapsible-close'),
    );
    expect(open).toMatch(/from \{\s*block-size: calc\(var\(--collapsible-content-height\) \* 0\);/);
    expect(open).toMatch(/to \{\s*block-size: var\(--collapsible-content-height\);/);
    const close = css.slice(css.indexOf('@keyframes cck-collapsible-close'));
    expect(close).toMatch(/from \{\s*block-size: var\(--collapsible-content-height\);/);
    expect(close).toMatch(/to \{\s*block-size: calc\(var\(--collapsible-content-height\) \* 0\);/);
  });

  it('runs the animation and the turn only under prefers-reduced-motion: no-preference', () => {
    const motion = reducedMotionBlocks(css).join('\n');
    expect(declarationsOf(motion, `${content}[data-state=open]`)).toContain(
      'animation: cck-collapsible-open var(--cck-collapsible-motion-duration) ease',
    );
    expect(declarationsOf(motion, `${content}[data-state=closed]`)).toContain(
      'animation: cck-collapsible-close var(--cck-collapsible-motion-duration) ease forwards',
    );
    expect(declarationsOf(motion, content)).toContain('overflow-y: clip');
    expect(declarationsOf(motion, indicator)).toContain('transition-duration: var(--cck-collapsible-motion-duration)');
    const outside = reducedMotionBlocks(css).reduce((sheet, block) => sheet.replace(block, ''), css);
    expect(outside).not.toMatch(/animation:|overflow|transition/);
  });
});

describe('collapsible tokens', () => {
  const own = tokenFile('collapsible');
  const accordion = tokenFile('accordion');
  const MODE = 'Default';
  /** [collapsible token, accordion collection, accordion token, accordion mode] */
  const COPIES = [
    ['trigger-padding-block', 'Accordion / Size', 'trigger-padding-block', 'md'],
    ['trigger-gap', 'Accordion / Structure', 'trigger-gap', MODE],
    ['trigger-radius', 'Accordion / Structure', 'basic-trigger-radius', MODE],
    ['trigger-color', 'Accordion / Structure', 'trigger-color', MODE],
    ['trigger-font-weight', 'Accordion / Structure', 'trigger-font-weight', MODE],
    ['font-family', 'Accordion / Size', 'font-family', 'md'],
    ['font-size', 'Accordion / Size', 'font-size', 'md'],
    ['line-height', 'Accordion / Size', 'line-height', 'md'],
    ['letter-spacing', 'Accordion / Size', 'letter-spacing', 'md'],
    ['icon-size', 'Accordion / Size', 'icon-size', 'md'],
    ['icon-color', 'Accordion / Structure', 'icon-color', MODE],
    ['content-color', 'Accordion / Structure', 'content-color', MODE],
    ['content-padding-block-start', 'Accordion / Size', 'content-padding-block-start', 'md'],
    ['content-padding-block-end', 'Accordion / Size', 'content-padding-block-end', 'md'],
    ['disabled-opacity', 'Accordion / Structure', 'disabled-opacity', MODE],
    ['focus-color', 'Accordion / Structure', 'focus-color', MODE],
    ['focus-width', 'Accordion / Structure', 'focus-width', MODE],
    ['focus-offset', 'Accordion / Structure', 'focus-offset', MODE],
  ] as const;

  it.each(COPIES)('%s equals the Accordion md value %s#%s', (name, collection, accordionName, mode) => {
    const value = own.get(`Collapsible / Structure#${name}#${MODE}`);
    expect(value).toBeDefined();
    expect(value).toBe(accordion.get(`${collection}#${accordionName}#${mode}`));
  });

  it('holds the 200ms motion duration as a raw value, as the Accordion', () => {
    expect(own.get('Collapsible / Structure#motion-duration#Default')).toBe('200ms');
    expect(accordion.get('Accordion / Structure#motion-duration#Default')).toBe('200ms');
    expect(structureTokenOf('.cck-collapsible', 'collapsible-motion-duration')).toBe('200ms');
  });

  it('names every token of the collection and no other', () => {
    expect([...own.keys()].length).toBe(COPIES.length + 1);
    expect(structureTokenOf('.cck-collapsible', 'collapsible-icon-size')).toBe(ref('size-16'));
  });

  it('refers to no Accordion token', () => {
    expect([...own.values()].join(' ')).not.toContain('accordion');
    expect(css).not.toContain('--cck-accordion');
  });
});
