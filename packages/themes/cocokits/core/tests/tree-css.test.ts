import { describe, expect, it } from 'vitest';
import {
  declarationsInList,
  declarationsOf,
  read,
  selectorsOf,
  sizeTokenOf,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

const css = read('dist', 'components', 'tree.css');
const item = '.cck-tree > .cck-tree__item';
const indicator = `${item} > .cck-tree__item-indicator`;
const checkbox = `${item} > .cck-tree__item-checkbox`;
/** The built sheet also holds the SvgIcon rules; the rules below are about the tree. */
const ownSelectors = (): string[] => selectorsOf(css).filter((selector) => !selector.startsWith('.cck-svg-icon'));
const forced = css.slice(css.indexOf('@media (forced-colors: active)'));

describe('tree output', () => {
  it('puts the rules inside @layer cocokits, in its entry and in the whole theme', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain('.cck-tree {');
    expect(read('dist', 'styles.css')).toContain(item);
  });

  it('emits its size tokens on the root class and never on :root', () => {
    expect(tokensCss).toContain('.cck-tree[data-size=sm] {');
    expect(tokensCss).toContain('.cck-tree, .cck-tree[data-size=md] {');
    const onRoot = tokensCss
      .split('  }')
      .filter((block) => block.includes(':root'))
      .join('');
    expect(onRoot).not.toContain('--cck-tree-');
  });

  it('reads its own tokens, the level the base writes and the indent an app may set; every token exists', () => {
    const names = [...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]))];
    expect(names.length).toBeGreaterThan(10);
    for (const name of names) {
      if (name === '--tree-level' || name === '--cck-tree-indent' || name.startsWith('--cck-svg-icon-')) continue;
      expect(name.startsWith('--cck-tree-'), name).toBe(true);
      expect(tokensCss, name).toContain(`${name}:`);
    }
    expect(css).not.toMatch(/var\(--cck-tree-level|--tree-[a-z]+-/);
  });

  it('starts every selector with the root class', () => {
    expect(ownSelectors().length).toBeGreaterThan(8);
    for (const selector of ownSelectors()) expect(selector.startsWith('.cck-tree'), selector).toBe(true);
  });

  it('sets the depth indent from --tree-level and --cck-tree-indent, and adds the indicator room to a leaf', () => {
    const base = declarationsOf(css, item) ?? '';
    expect(base).toContain('--tree-level');
    expect(base).toContain('--cck-tree-indent');
    expect(base).toContain('min-block-size: var(--cck-tree-item-height)');
    const leaf = declarationsOf(css, `${item}:not([data-expandable])`) ?? '';
    expect(leaf).toContain('--cck-tree-item-indicator-min-size');
    expect(leaf).toContain('--cck-tree-item-gap');
  });

  it('draws hover, selected, focus, danger and disabled', () => {
    expect(declarationsOf(css, `${item}:hover:not([data-disabled])`)).toContain('item-highlight-bg');
    expect(declarationsOf(css, `${item}[data-selected]`)).toContain('item-selected-bg');
    expect(declarationsOf(css, `${item}[data-selected]:hover:not([data-disabled])`)).toContain(
      'item-selected-highlight-bg',
    );
    expect(declarationsOf(css, `${item}:focus-visible`)).toContain('outline: var(--cck-tree-focus-width) solid');
    expect(declarationsOf(css, `${item}:focus-visible`)).toContain(
      'outline-offset: calc(-1 * var(--cck-tree-focus-offset))',
    );
    expect(declarationsOf(css, `${item}[data-color=danger]`)).toContain('item-danger-color');
    expect(declarationsOf(css, `${item}[data-disabled]`)).toContain('opacity: var(--cck-tree-item-disabled-opacity)');
    expect(css).not.toMatch(/transition[^;]*background/);
  });

  it('gives the indicator a 24px box, a turn while closed, and a transition only without reduced motion', () => {
    const own = declarationsOf(css, indicator) ?? '';
    expect(own).toContain('min-inline-size: var(--cck-tree-item-indicator-min-size)');
    expect(own).toContain('min-block-size: var(--cck-tree-item-indicator-min-size)');
    expect(own).toContain('rotate: -90deg');
    expect(declarationsOf(css, `${indicator}[data-expanded]`)).toContain('rotate: none');
    expect(declarationsOf(css, `${indicator}[hidden]`)).toContain('display: none');
    const motion = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference)'));
    expect(motion).toContain('transition: rotate');
    expect(css.indexOf('transition: rotate')).toBeGreaterThan(css.indexOf('@media (prefers-reduced-motion'));
  });

  it('restates [hidden] on the root, the item and the indicator, and sets the display of the tag parts', () => {
    for (const selector of ['.cck-tree', item, indicator]) {
      expect(declarationsOf(css, `${selector}[hidden]`), selector).toContain('display: none');
    }
    expect(declarationsOf(css, '.cck-tree')).toContain('display: flex');
    expect(declarationsOf(css, item)).toContain('display: flex');
    expect(declarationsOf(css, indicator)).toContain('display: inline-flex');
  });

  it('keeps a selected node, focus, disabled and danger visible in forced colors', () => {
    expect(declarationsOf(forced, `${item}[data-selected]`)).toContain('Highlight');
    expect(declarationsOf(forced, `${item}:focus-visible`)).toContain('Highlight');
    expect(declarationsOf(forced, `${item}:focus-visible`)).toContain(
      'outline-offset: calc(-1 * var(--cck-tree-focus-offset))',
    );
    expect(declarationsOf(forced, `${item}[data-color=danger]`)).toContain('CanvasText');
    expect(forced).toContain('GrayText');
    expect(forced).toContain('opacity: 1');
  });

  it('draws the checkbox as a 24px part with a box, a tick for selected and a dash for indeterminate', () => {
    const own = declarationsOf(css, checkbox) ?? '';
    expect(own).toContain('display: inline-flex');
    expect(own).toContain('min-inline-size: var(--cck-tree-item-checkbox-min-size)');
    expect(own).toContain('min-block-size: var(--cck-tree-item-checkbox-min-size)');
    expect(own).toContain('color: transparent');
    expect(declarationsOf(css, `${checkbox}[hidden]`)).toContain('display: none');
    expect(declarationsOf(css, `${checkbox}::before`)).toContain('inline-size: var(--cck-tree-item-checkbox-size)');
    expect(declarationsOf(css, `${checkbox}[data-selected]`)).toContain('item-checkbox-mark-color');
    expect(declarationsInList(css, `${checkbox}[data-selected]::before`)).toContain('item-checkbox-checked-bg');
    expect(declarationsInList(css, `${checkbox}[data-indeterminate]::before`)).toContain('item-checkbox-checked-bg');
    expect(declarationsOf(css, `${checkbox}[data-indeterminate]::after`)).toContain('content');
    expect(sizeTokenOf('.cck-tree', 'sm', 'tree-item-checkbox-size')).toBe('var(--cck-size-14)');
    expect(sizeTokenOf('.cck-tree', 'lg', 'tree-item-checkbox-size')).toBe('var(--cck-size-20)');
    expect(structureTokenOf('.cck-tree', 'tree-item-checkbox-min-size')).toBe('var(--cck-size-24)');
    expect(structureTokenOf('.cck-tree', 'tree-item-checkbox-checked-bg')).toBe('var(--cck-brand-color)');
    expect(structureTokenOf('.cck-tree', 'tree-item-checkbox-mark-color')).toBe('var(--cck-brand-on-color)');
  });

  it('keeps the filled checkbox box visible in forced colors', () => {
    expect(declarationsInList(forced, `${checkbox}[data-selected]::before`)).toContain('Highlight');
    expect(declarationsInList(forced, `${checkbox}[data-indeterminate]::before`)).toContain('Highlight');
    expect(declarationsOf(forced, `${checkbox}[data-selected]`)).toContain('HighlightText');
    expect(declarationsOf(forced, `${checkbox}[data-indeterminate]::after`)).toContain('HighlightText');
  });

  it('has the size tokens per mode, a row of 24px or more, and the structure tokens', () => {
    expect(sizeTokenOf('.cck-tree', 'sm', 'tree-item-height')).toBe('var(--cck-control-xs)');
    expect(sizeTokenOf('.cck-tree', 'md', 'tree-item-height')).toBe('var(--cck-control-sm)');
    expect(sizeTokenOf('.cck-tree', 'lg', 'tree-item-height')).toBe('var(--cck-control-md)');
    expect(structureTokenOf('.cck-tree', 'tree-item-indicator-min-size')).toBe('var(--cck-size-24)');
    expect(structureTokenOf('.cck-tree', 'tree-item-selected-bg')).toBe('var(--cck-surface-3)');
  });
});
