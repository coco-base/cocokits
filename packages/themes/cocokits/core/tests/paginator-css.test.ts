import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  declarationsInList,
  declarationsOf,
  read,
  ref,
  selectorsOf,
  sizePx,
  sizeTokenOf,
  structureTokenOf,
  tokenOf,
  tokensCss,
} from './css-test-helpers';

const css = read('dist', 'components', 'paginator.css');
const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
const ROOT = '.cck-paginator';
const BUTTONS = ['first', 'previous', 'next', 'last'] as const;
const MODES = ['sm', 'md'] as const;
const DENSITIES = ['normal', 'compact', 'comfortable'] as const;
const tokenFile = JSON.parse(
  readFileSync(join(import.meta.dirname, '..', 'src', 'tokens', 'paginator.tokens.json'), 'utf8'),
) as { collections: { name: string; tokens: { name: string; valuesByMode: Record<string, string> }[] }[] };
const value = (collection: string, name: string, mode = 'Default'): string | undefined =>
  tokenFile.collections.find((c) => c.name === collection)?.tokens.find((t) => t.name === name)?.valuesByMode[mode];

describe('paginator output', () => {
  it('puts the rules inside @layer cocokits, in its entry and in the whole theme', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain(`${ROOT} {`);
  });

  it('emits the size modes on the class, default sm, and the structure on the class', () => {
    expect(tokensCss).toContain(`${ROOT}[data-size=md] {`);
    expect(tokensCss).toContain(`${ROOT}, ${ROOT}[data-size=sm] {`);
    expect(structureTokenOf(ROOT, 'paginator-radius')).toBeDefined();
  });

  it('sizes the controls from control-sm and control-md: at least 24 by 24, 32px at sm', () => {
    const rule = declarationsOf(css, '.cck-paginator__item') ?? '';
    expect(css).toContain('min-inline-size: var(--cck-paginator-size)');
    expect(css).toContain('block-size: var(--cck-paginator-size)');
    expect(rule).toBeDefined();
    for (const mode of MODES) {
      expect(sizeTokenOf(ROOT, mode, 'paginator-size'), mode).toBe(ref(`control-${mode}`));
      for (const density of DENSITIES)
        expect(
          sizePx(tokenOf(`[data-cck-spacing=${density}]`, `control-${mode}`)),
          `${mode} ${density}`,
        ).toBeGreaterThanOrEqual(24);
    }
    expect(sizePx(tokenOf('[data-cck-spacing=normal]', 'control-sm'))).toBe(32);
  });

  it('reads only its own tokens, and every one exists in tokens.css', () => {
    const names = [...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]))];
    expect(names.length).toBeGreaterThan(15);
    for (const name of names) {
      if (name.startsWith('--_')) {
        expect(css, name).toContain(`${name}:`);
        continue;
      }
      expect(name.startsWith('--cck-paginator-'), name).toBe(true);
      expect(tokensCss, name).toContain(`${name}:`);
    }
  });

  it('gives the controls and the items the outline recipe: fill, border, shadow, text', () => {
    const item = css.slice(css.indexOf('--_fill: var(--cck-paginator-bg)') - 40);
    expect(item).toContain('--_fill: var(--cck-paginator-bg)');
    expect(item).toContain('background-color: var(--_fill)');
    expect(item).toContain('border-color: var(--cck-paginator-border-color)');
    expect(item).toContain('box-shadow: var(--cck-paginator-shadow)');
    expect(value('Paginator / Structure', 'bg')).toBe('{Theme / Color#surface/1}');
    expect(value('Paginator / Structure', 'border-color')).toBe('{Theme / Color#border/2}');
    expect(value('Paginator / Structure', 'shadow')).toBe('{Theme / Shadow#shadow-xs}');
    expect(value('Paginator / Structure', 'text-color')).toBe('{Theme / Color#text/1}');
    expect(value('Paginator / Structure', 'label-color')).toBe('{Theme / Color#text/2}');
    expect(value('Paginator / Structure', 'ellipsis-color')).toBe('{Theme / Color#text/3}');
    expect(value('Paginator / Structure', 'radius')).toBe('{Theme / Radius#radius-md}');
  });

  it('fills the current item with brand/color and brand/on-color, and keeps it on hover and press', () => {
    const current = declarationsOf(css, `${ROOT}__item[data-current]`) ?? '';
    expect(current).toContain('--_fill: var(--cck-paginator-current-bg)');
    expect(current).toContain('--_ink: var(--cck-paginator-current-text-color)');
    expect(value('Paginator / Structure', 'current-bg')).toBe('{Theme / Color#brand/color}');
    expect(value('Paginator / Structure', 'current-text-color')).toBe('{Theme / Color#brand/on-color}');
    expect(css).toMatch(
      /\[data-current\]:hover:not\(\[data-disabled\], :disabled\),[^{]*\[data-current\]:active[^{]*\{\s*background-color: var\(--cck-paginator-current-bg\)/,
    );
  });

  it('mixes the text into the fill on hover and press, never on a disabled control', () => {
    expect(css).toContain(`${ROOT}__first:hover:not([data-disabled], :disabled)`);
    expect(css).toContain(`${ROOT}__item:active:not([data-disabled], :disabled)`);
    expect(css).toContain('color-mix(in srgb, var(--_fill), var(--_ink) var(--cck-paginator-hover-mix))');
    expect(css).toContain('color-mix(in srgb, var(--_fill), var(--_ink) var(--cck-paginator-active-mix))');
    expect(value('Paginator / Structure', 'hover-mix')).toBe('{Theme / Opacity#opacity-10}');
    expect(value('Paginator / Structure', 'active-mix')).toBe('{Theme / Opacity#opacity-20}');
  });

  it('fades a disabled control (focusable, aria-disabled) with the disabled opacity and not-allowed', () => {
    const rule = /\.cck-paginator__item\[data-disabled\],\s*\.cck-paginator__item:disabled\s*\{([^}]*)\}/.exec(css);
    expect(rule?.[1]).toContain('opacity: var(--cck-paginator-disabled-opacity)');
    expect(rule?.[1]).toContain('cursor: not-allowed');
    expect(value('Paginator / Structure', 'disabled-opacity')).toBe('{Theme / Opacity#opacity-50}');
  });

  it('rings the focus with :focus-visible, for the controls and the items', () => {
    for (const part of [...BUTTONS, 'item']) expect(css, part).toContain(`${ROOT}__${part}:focus-visible`);
    expect(css).toContain('outline: var(--cck-paginator-focus-width) solid var(--cck-paginator-focus-color)');
    expect(value('Paginator / Structure', 'focus-color')).toBe('{Theme / Color#focus/2}');
  });

  it('draws the ellipsis as a box with no fill in text/3', () => {
    const rule = declarationsOf(css, `${ROOT}__ellipsis`) ?? '';
    expect(rule).toContain('color: var(--cck-paginator-ellipsis-color)');
    expect(rule).not.toContain('background');
  });

  it('sets the icon size on the four controls, from the size tokens', () => {
    expect(css).toContain('font-size: var(--cck-paginator-icon-size)');
    expect(sizeTokenOf(ROOT, 'sm', 'paginator-icon-size')).toBe(ref('size-16'));
    expect(sizeTokenOf(ROOT, 'md', 'paginator-icon-size')).toBe(ref('size-20'));
  });

  it('keeps text in the four controls clear of the border, and a control with only the icon square', () => {
    const rule =
      /\.cck-paginator__last \{([^}]*font-size: var\(--cck-paginator-icon-size\)[^}]*)\}/.exec(css)?.[1] ?? '';
    // The padding of the page items, and never more than the room between the icon and the border.
    expect(rule.replace(/\s+/g, ' ')).toContain(
      'padding-inline: min(var(--cck-paginator-item-padding-inline), (var(--cck-paginator-size) - var(--cck-paginator-icon-size)) / 2 - var(--cck-paginator-border-width))',
    );
  });

  it('keeps a wrapping root with no container query: labels never break, only the pages wrap, controls keep the end edge', () => {
    expect(css).not.toContain('container-type');
    expect(css).not.toContain('@container');
    const root = declarationsOf(css, ROOT) ?? '';
    expect(root).toContain('flex-wrap: wrap');
    expect(root).toContain('justify-content: flex-start');
    expect(css).toMatch(/\.cck-paginator__page-size-label,\s*\.cck-paginator__range-label \{[^}]*white-space: nowrap/);
    const range = declarationsOf(css, `${ROOT}__range-label`) ?? '';
    expect(range).toContain('margin-inline-end: auto');
    expect(range).not.toMatch(/margin-inline(-start)?: auto/);
    const controls = declarationsOf(css, `${ROOT}__controls`) ?? '';
    expect(controls).toContain('margin-inline-start: auto');
    expect(controls).toContain('min-inline-size: 0');
    expect(css).not.toMatch(/\.cck-paginator__controls[^{}]*\{[^}]*flex-wrap/);
    const list = declarationsOf(css, `${ROOT}__list`) ?? '';
    for (const declaration of ['flex-wrap: wrap', 'justify-content: center', 'min-inline-size: 0'])
      expect(list).toContain(declaration);
  });

  it('sizes the page-size Select from the paginator token: 80px at sm, 96px at md', () => {
    expect(css).toMatch(
      /\.cck-paginator__page-size > \.cck-select \{\s*inline-size: var\(--cck-paginator-select-inline-size\);\s*min-inline-size: var\(--cck-paginator-select-inline-size\)/,
    );
    expect(sizeTokenOf(ROOT, 'sm', 'paginator-select-inline-size')).toBe(ref('size-80'));
    expect(sizeTokenOf(ROOT, 'md', 'paginator-select-inline-size')).toBe(ref('size-96'));
  });

  it('gives the items no color transition, and keeps it on the four controls', () => {
    expect(declarationsOf(css, `${ROOT}__item`) ?? '').toContain('transition: none');
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{[^}]*transition-property: background-color/,
    );
  });

  it('has the forced-colors rules: GrayText disabled, Highlight focus', () => {
    expect(forced).toMatch(/\[data-disabled\],[^{]*:disabled \{\s*border-color: GrayText;\s*color: GrayText/);
    expect(forced).toMatch(/:focus-visible \{\s*outline-color: Highlight/);
  });

  it('keeps the enabled current item HighlightText on Highlight at rest, on hover and on press', () => {
    const item = `${ROOT}__item[data-current]:not([data-disabled], :disabled)`;
    for (const state of ['', ':hover', ':active']) {
      const rule = declarationsInList(forced, `${item}${state}`) ?? '';
      expect(rule, state).toContain('forced-color-adjust: none');
      expect(rule, state).toContain('border-color: Highlight;');
      expect(rule, state).toContain('background-color: Highlight;');
      expect(rule, state).toContain('color: HighlightText');
    }
  });

  it('never opts a disabled current item out of forced colors', () => {
    const optOuts = [...forced.matchAll(/([^{}]+)\{[^{}]*forced-color-adjust[^{}]*\}/g)].flatMap((match) =>
      match[1].split(/,(?![^(]*\))/).map((selector) => selector.trim()),
    );
    expect(optOuts.length).toBeGreaterThan(0);
    for (const selector of optOuts) expect(selector).toContain('[data-current]:not([data-disabled], :disabled)');
  });

  it('turns the color transition on only when motion is allowed', () => {
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{[^}]*transition-property: background-color/,
    );
  });

  it('restates [hidden] on the tag and reaches no part but its own', () => {
    expect(declarationsOf(css, `${ROOT}[hidden]`)).toContain('display: none');
    for (const selector of selectorsOf(css))
      for (const [name] of selector.matchAll(/\.cck-[\w-]+/g))
        expect(name, selector).toMatch(/^\.cck-(paginator(__[\w-]+)?|select)$/);
  });
});
