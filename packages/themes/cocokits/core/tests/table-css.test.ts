import { describe, expect, it } from 'vitest';
import { declarationsInList, read, ref, selectorsOf, structureTokenOf, tokensCss } from './css-test-helpers';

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
      expect(selector).not.toMatch(/:nth-/);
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

  it('fades a disabled trigger once: a trigger disabled by itself, not one in a disabled row', () => {
    const cells = ':is(.cck-table__row-header-cell, .cck-table__cell)';
    const skip = ':not(.cck-button, .cck-icon-button)';
    const own = `${bodyRow}:not([data-disabled]) > ${cells} > .cck-table__expand-trigger${skip}:disabled`;
    expect(rule(own)).toContain('opacity: var(--cck-table-disabled-opacity)');
    expect(rule(`${bodyRow} > ${cells} > .cck-table__expand-trigger${skip}:disabled`)).not.toContain('opacity');
    const sort = `${root} > .cck-table__header > .cck-table__header-row > .cck-table__header-cell > .cck-table__sort-trigger`;
    expect(rule(`${sort}${skip}:disabled`)).toContain('opacity: var(--cck-table-disabled-opacity)');
    for (const selector of [own, `${sort}${skip}:disabled`]) {
      expect(declarationsInList(forced, selector), selector).toMatch(/color: GrayText;\s*opacity: 1/);
    }
  });

  it('restates [hidden] on the parts that set display', () => {
    expect(css).toContain('.cck-table__container[hidden]');
    expect(css).toContain('.cck-table__sort-trigger:not(.cck-button, .cck-icon-button)[hidden]');
    expect(css).toContain('.cck-table__expand-trigger:not(.cck-button, .cck-icon-button)[hidden]');
  });

  it('adapts to forced colors and reduced motion', () => {
    expect(forced).toContain('CanvasText');
    expect(forced).toContain('Highlight');
    expect(forced).toContain('GrayText');
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
  });
});

describe('table colors and look', () => {
  const headerCell = `${root} > .cck-table__header > .cck-table__header-row > .cck-table__header-cell`;
  const band = (token: string): string =>
    `color-mix(in srgb, var(--cck-table-bg), var(--cck-table-${token}) var(--cck-table-band-mix))`;
  const token = (name: string): string | undefined => structureTokenOf('.cck-table', `table-${name}`);
  /** The declarations of every rule whose selector list holds `selector`, joined. */
  const all = (selector: string): string =>
    [...css.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{([^}]*)\}/g)]
      .filter((match) => splitList(match[1]).includes(selector))
      .map((match) => match[2])
      .join(' ');

  it('reads the tokens from the theme colors and keeps no highlight token', () => {
    expect(token('border-color')).toBe(ref('border-2'));
    expect(token('header-color')).toBe(ref('text-1'));
    expect(token('indicator-color')).toBe(ref('text-1'));
    expect(token('selected-bg')).toBe(ref('brand-container'));
    expect(token('selected-color')).toBe(ref('text-1'));
    expect(token('selected-border-color')).toBe(ref('brand-edge'));
    expect(token('sorted-header-bg')).toBe(ref('surface-2'));
    expect(token('striped-bg')).toBe(ref('surface-2'));
    expect(token('band-mix')).toBe(ref('opacity-50'));
    expect(token('indicator-hint-opacity')).toBe(ref('opacity-50'));
    expect(css).not.toContain('selected-highlight-bg');
    expect(tokensCss).not.toContain('--cck-table-selected-highlight-bg');
  });

  it('paints the header, footer, detail and hover fills as the band of their token', () => {
    expect(all(headerCell)).toContain(`background-color: ${band('header-bg')}`);
    expect(all(`${root} > .cck-table__footer > .cck-table__footer-row > .cck-table__footer-cell`)).toContain(
      `background-color: ${band('footer-bg')}`,
    );
    expect(all(`${root} > .cck-table__body > .cck-table__detail-row > .cck-table__detail-cell`)).toContain(
      `background-color: ${band('detail-bg')}`,
    );
    expect(
      rule(`${root}[data-hover-effect] > .cck-table__body > .cck-table__row:not([data-color], [data-disabled]):hover`),
    ).toContain(`background-color: ${band('hover-bg')}`);
  });

  it('tints a status row with the band of its family and keeps its ink', () => {
    for (const family of ['success', 'warning', 'danger']) {
      const declarations = rule(`${bodyRow}[data-color='${family}']`.replace(/'/g, ''));
      expect(declarations).toContain(`background-color: ${band(`${family}-bg`)}`);
      expect(declarations).toContain(`color: var(--cck-table-${family}-color)`);
    }
  });

  it('fills a selected row, its text and its dividers, and layers the hover over the fill', () => {
    const selected = rule(`${bodyRow}[data-selected]`);
    expect(selected).toContain('background-color: var(--cck-table-selected-bg)');
    expect(selected).toContain('color: var(--cck-table-selected-color)');
    const dividers =
      /([^{}]*)\{\s*border-block-start-color: var\(--cck-table-selected-border-color\)/.exec(css)?.[1] ?? '';
    expect(dividers).toContain(`${bodyRow}[data-selected] > *`);
    expect(dividers).toContain(`${bodyRow}[data-selected] + * > *`);
    expect(dividers).toContain(`${bodyRow}[data-selected] + .cck-table__detail-row[hidden] + * > *`);
    // The last row of a body: the line below it belongs to the next body.
    expect(dividers).toContain(
      `${root} > .cck-table__body:has(> .cck-table__row[data-selected]:last-child, > .cck-table__row[data-selected] + .cck-table__detail-row[hidden]:last-child) + .cck-table__body > :first-child > *`,
    );
    expect(
      rule(`${root}[data-hover-effect] > .cck-table__body > .cck-table__row[data-selected]:not([data-disabled]):hover`),
    ).toContain(
      'color-mix(in srgb, var(--cck-table-selected-bg), var(--cck-table-text-color) var(--cck-table-trigger-hover-mix))',
    );
  });

  it('draws the divider of a body row above it, so a cell with a rowspan ends without one, and none above the first', () => {
    const line = 'border-block-start: var(--cck-table-border-width) solid var(--_divider)';
    for (const part of [
      'row > .cck-table__cell',
      'row > .cck-table__row-header-cell',
      'detail-row > .cck-table__detail-cell',
    ])
      expect(all(`${root} > .cck-table__body > .cck-table__${part}`), part).toContain(line);
    expect(all(`${bodyRow} > .cck-table__cell`)).not.toContain('border-block-end: var');
    expect(rule(`${root} > .cck-table__body:first-of-type > :first-child > *`)).toContain('border-block-start: 0');
  });

  it('gives a plain cell in a header row the box of a header cell', () => {
    const plain = all(`${root} > .cck-table__header > .cck-table__header-row > .cck-table__cell`);
    const box = all(
      `${root} > :is(.cck-table__header, .cck-table__body) > :is(.cck-table__header-row, .cck-table__row) > .cck-table__cell`,
    );
    expect(box).toContain('padding-block: var(--cck-table-cell-padding-block)');
    expect(box).toContain('padding-inline: var(--cck-table-cell-padding-inline)');
    expect(plain).toContain(`background-color: ${band('header-bg')}`);
    expect(plain).toContain('border-block-end: var(--cck-table-border-width) solid');
  });

  it('fills a sorted header cell', () => {
    expect(rule(`${headerCell}[data-sort-direction]`)).toContain('background-color: var(--cck-table-sorted-header-bg)');
  });

  it('draws every divider of a cell in one color, which a sorted header cell replaces with the edge of its fill', () => {
    expect(all(headerCell)).toContain('--_divider: var(--cck-table-border-color)');
    expect(all(headerCell)).toContain('border-block-end: var(--cck-table-border-width) solid var(--_divider)');
    expect(rule(`${headerCell}[data-sort-direction]`)).toContain(
      '--_divider: var(--cck-table-sorted-header-border-color)',
    );
    expect(token('sorted-header-border-color')).toBe(ref('neutral-edge'));
  });

  it('shows the indicator of a column that is not sorted at the hint opacity, only under the pointer or focus', () => {
    const hint = selectorsOf(css).find((s) => s.includes(':not([data-sort-direction]):is(:hover')) ?? '';
    expect(hint).toContain(':focus-visible');
    const declarations = rule(hint);
    expect(declarations).toContain('opacity: var(--cck-table-indicator-hint-opacity)');
    expect(declarations).toContain('visibility: visible');
    expect(css).not.toContain('aria-busy');
  });

  it('draws an edge on the sticky columns, and none without dividers', () => {
    const first =
      selectorsOf(css).find((s) => s.startsWith('.cck-table[data-sticky-first-column]:not([data-grid-lines=none])')) ??
      '';
    const last =
      selectorsOf(css).find((s) => s.startsWith('.cck-table[data-sticky-last-column]:not([data-grid-lines=none]')) ??
      '';
    expect(rule(first)).toContain('border-inline-end: var(--cck-table-border-width) solid var(--_divider)');
    expect(rule(last)).toContain('border-inline-start: var(--cck-table-border-width) solid var(--_divider)');
  });

  it('stripes the odd rows under data-striped, with status and selected rows left out and a full hover', () => {
    const striped = `${root}[data-striped] > .cck-table__body > .cck-table__row:not([data-color], [data-selected])[data-parity=odd]`;
    expect(rule(striped)).toContain(`background-color: ${band('striped-bg')}`);
    expect(css.indexOf(striped)).toBeLessThan(css.indexOf(`${bodyRow}[data-selected]`));
    const hover = `${root}[data-hover-effect][data-striped] > .cck-table__body > .cck-table__row:not([data-color], [data-selected], [data-disabled])[data-parity=odd]:hover`;
    expect(rule(hover)).toContain('background-color: var(--cck-table-striped-bg)');
    expect(css.indexOf(hover)).toBeGreaterThan(css.indexOf(`${bodyRow}:not([data-color], [data-disabled]):hover`));
  });

  it('draws the indicator in the ink of a Button rendered as the trigger', () => {
    const trigger = `${headerCell} > .cck-table__sort-trigger`;
    const inButton = `${trigger}:is(.cck-button, .cck-icon-button) > .cck-table__sort-indicator`;
    expect(rule(`${trigger} > .cck-table__sort-indicator`)).toContain('color: var(--cck-table-indicator-color)');
    expect(rule(inButton)).toContain('color: inherit');
  });

  it('skips a Button or an Icon button rendered as a trigger, on every rule of the trigger', () => {
    const skip = ':not(.cck-button, .cck-icon-button)';
    for (const part of ['sort', 'expand']) {
      const rules = selectorsOf(css)
        .flatMap(splitList)
        .filter((selector) => selector.split(' > ').pop()?.includes(`.cck-table__${part}-trigger`));
      expect(rules.length, part).toBeGreaterThan(0);
      for (const selector of rules) expect(selector, selector).toContain(skip);
    }
  });
});
