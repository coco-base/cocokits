import { describe, expect, it } from 'vitest';
import { declarationsInList, read, selectorsOf, tokensCss } from './css-test-helpers';

const css = read('dist', 'components', 'table.css');
const rule = (selector: string): string => declarationsInList(css, selector) ?? '';
const root = '.cck-table';
const bodyRow = `${root} > .cck-table__body > .cck-table__row`;
const forced = css.split('@media (forced-colors: active)')[1] ?? '';

/** Splits a selector list at the commas outside parentheses. */
function splitList(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of list) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  return [...parts, current.trim()];
}

describe('table output', () => {
  it('puts the rules inside @layer cocokits, into the whole theme and with the SvgIcon rules', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain('.cck-table__container {');
    expect(css).toContain('.cck-svg-icon');
  });

  it('emits the size modes on the root and the structure tokens on the root and the container', () => {
    expect(tokensCss).toContain('.cck-table[data-size=sm] {');
    expect(tokensCss).toContain('.cck-table, .cck-table[data-size=md] {');
    expect(tokensCss).toContain('.cck-table[data-size=lg] {');
    expect(tokensCss).toMatch(/\.cck-table, \.cck-table__container \{[^}]*--cck-table-border-color:/);
  });

  it('names only Table classes and never a tag, a state class or the nth-child', () => {
    for (const selector of selectorsOf(css).flatMap(splitList)) {
      if (selector.includes('.cck-svg-icon') && !selector.includes('.cck-table')) continue;
      expect(selector.trim(), selector).toMatch(/^(\.cck-table|:where|\.cck-svg)/);
      expect(selector).not.toContain('nth-child(');
    }
    expect(css).not.toMatch(/\.cck-table--|\.is-/);
  });

  it('draws the box on the container and the cells from tokens', () => {
    const container = rule('.cck-table__container');
    expect(container).toContain('border: var(--cck-table-border-width) solid var(--cck-table-border-color)');
    expect(container).toContain('border-radius: var(--cck-table-radius)');
    expect(container).toContain('overflow: auto');
    expect(rule(root)).toContain('border-collapse: separate');
    expect(rule(root)).toContain('inline-size: 100%');
  });

  it('keys every option to its attribute on the root', () => {
    for (const attr of [
      '[data-grid-lines=full]',
      '[data-grid-lines=none]',
      '[data-hover-effect]',
      '[data-sticky-header]',
      '[data-sticky-footer]',
      '[data-sticky-first-column]',
      '[data-sticky-last-column]',
    ]) {
      expect(css, attr).toContain(`.cck-table${attr} >`);
    }
    for (const family of ['success', 'warning', 'danger']) {
      expect(rule(`${bodyRow}[data-color=${family}]`)).toContain(`--cck-table-${family}-bg`);
    }
  });

  it('sticks the cells, not the groups, and keeps the corner above both', () => {
    const header = `${root}[data-sticky-header] > .cck-table__header > .cck-table__header-row > .cck-table__header-cell`;
    expect(rule(header)).toContain('position: sticky');
    expect(rule(header)).toContain('inset-block-start: 0');
    expect(css).not.toMatch(/\.cck-table__(header|footer|body)\s*\{[^}]*sticky/);
    expect(css).toContain('calc(var(--cck-table-sticky-z-index) + 2)');
  });

  it('lets the selected fill win over a color and turns the expand icon while collapsed', () => {
    expect(css.indexOf(`${bodyRow}[data-selected]`)).toBeGreaterThan(css.indexOf(`${bodyRow}[data-color='danger']`));
    expect(css).toContain('[data-expanded]) > .cck-svg-icon');
    expect(css).toContain('rotate: -90deg');
    expect(css).toContain('[data-sort-direction=ascending]');
  });

  it('restates [hidden] on the parts that set display', () => {
    expect(css).toContain('.cck-table__container[hidden]');
    expect(css).toContain('.cck-table__sort-trigger[hidden]');
    expect(css).toContain('.cck-table__expand-trigger[hidden]');
  });

  it('adapts to forced colors and reduced motion', () => {
    expect(forced).toContain('CanvasText');
    expect(forced).toContain('Highlight');
    expect(forced).toContain('GrayText');
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
  });
});
