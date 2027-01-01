import { describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '../src/theme-config';
import {
  declarationsInList,
  declarationsOfAll,
  read,
  ref,
  selectorsOf,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

const entryCss = read('dist', 'components', 'breadcrumb.css');
const stylesCss = read('dist', 'styles.css');
const rule = (selector: string): string => declarationsInList(entryCss, selector) ?? '';
const all = (selector: string): string => declarationsOfAll(entryCss, selector);

const LONE_ICON = '> .cck-svg-icon:only-child:not([data-size])';
const ICON_SEPARATOR = `.cck-breadcrumb__separator:has(${LONE_ICON})`;
const LINK_LOOK = '.cck-breadcrumb__link:not(.cck-button, .cck-icon-button)';

const TOKENS = {
  gap: 'spacing-3',
  'font-family': 'text-sm-font-family',
  'font-size': 'text-sm-font-size',
  'line-height': 'text-sm-line-height',
  'letter-spacing': 'text-sm-letter-spacing',
  'font-weight': 'font-weight-regular',
  'page-font-weight': 'font-weight-medium',
  'link-color': 'text-2',
  'link-hover-color': 'text-1',
  'page-color': 'text-1',
  'separator-color': 'text-3',
  'separator-icon-size': 'size-14',
  'ellipsis-icon-size': 'size-16',
  'icon-size': 'size-16',
  'icon-gap': 'spacing-3',
  'target-size': 'size-24',
  'link-radius': 'radius-sm',
  'focus-color': 'focus-2',
  'focus-width': 'border-width-2',
  'focus-offset': 'spacing-2',
};

describe('breadcrumb config', () => {
  it('has no option and no theme icon name', () => {
    expect(cocokitsThemeConfig.components.breadcrumb).toEqual({});
  });
});

describe('breadcrumb tokens', () => {
  it.each(Object.entries(TOKENS))('puts %s on .cck-breadcrumb as an alias', (name, target) => {
    expect(structureTokenOf('.cck-breadcrumb', `breadcrumb-${name}`)).toBe(ref(target));
  });

  it('never puts a breadcrumb token on :root', () => {
    expect(tokensCss).not.toMatch(/:root[^{]*\{[^}]*--cck-breadcrumb/);
  });
});

describe('breadcrumb output', () => {
  it.each(['styles.css', 'components/breadcrumb.css'])('puts the rules of dist/%s inside @layer cocokits', (name) => {
    const css = read('dist', name);
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(css).toContain('.cck-breadcrumb__list');
  });

  it('names only breadcrumb classes, their own states and a direct SvgIcon child, and skips a Button or Icon button link', () => {
    const selectors = selectorsOf(entryCss)
      .flatMap((list) => list.split(/,\s*(?![^(]*\))/))
      .filter((s) => s.includes('.cck-breadcrumb'))
      // Two rules with a longer path have a test of their own: the separator that keeps to its item and the lone icon.
      .filter((s) => !s.includes(ICON_SEPARATOR) && !s.includes(':only-child'));
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors)
      expect(selector).toMatch(
        /^\.cck-breadcrumb__(list|item|link|page|separator|ellipsis)(:not\(\.cck-button, \.cck-icon-button\))?(:hover|:focus-visible|\[hidden\]|( > \.cck-svg-icon:not\(\[data-size\]\)))?$|^\.cck-breadcrumb$|^\.cck-breadcrumb__item > \.cck-breadcrumb__ellipsis$/,
      );
  });

  it('keeps the rules in the whole theme sheet', () => {
    expect(stylesCss).toContain('.cck-breadcrumb__link');
  });

  it('restates [hidden] on every part with a display, and sets no overflow on the item or the list', () => {
    for (const part of ['list', 'item', 'separator', 'ellipsis'])
      expect(rule(`.cck-breadcrumb__${part}[hidden]`)).toContain('display: none');
    expect(rule('.cck-breadcrumb__item')).not.toContain('overflow');
    expect(rule('.cck-breadcrumb__list')).not.toContain('overflow');
  });
});

describe('breadcrumb layout', () => {
  it('wraps the list as a centred flex row with the gap on both axes and no marker', () => {
    const list = rule('.cck-breadcrumb__list');
    expect(list).toContain('display: flex');
    expect(list).toContain('flex-wrap: wrap');
    expect(list).toContain('align-items: center');
    expect(list).toContain('gap: var(--cck-breadcrumb-gap)');
    expect(list).toContain('list-style: none');
    expect(list).toContain('margin: 0');
    expect(list).toContain('padding: 0');
  });

  it('lets the item shrink within its row', () => {
    const item = rule('.cck-breadcrumb__item');
    expect(item).toContain('display: inline-flex');
    expect(item).toContain('min-inline-size: 0');
    expect(item).toContain('max-inline-size: 100%');
  });

  it('keeps an icon separator beside the item before it, so no wrapped row begins with one', () => {
    const room = 'var(--cck-breadcrumb-separator-icon-size) + var(--cck-breadcrumb-gap)';
    const before = rule(`.cck-breadcrumb__item:has(+ .cck-breadcrumb__separator ${LONE_ICON})`);
    expect(before).toContain(`margin-inline-end: calc(${room})`);
    const separator = rule(`.cck-breadcrumb__item + ${ICON_SEPARATOR}`);
    expect(separator).toContain(`margin-inline-start: calc(-1 * (${room}))`);
    expect(separator).toContain('flex: none');
  });

  it('gives an icon without text no space after it', () => {
    for (const part of ['link:not(.cck-button, .cck-icon-button)', 'page'])
      expect(
        rule(
          `.cck-breadcrumb__${part}:where([aria-label], [aria-labelledby]) > .cck-svg-icon:only-child:not([data-size])`,
        ),
      ).toContain('margin-inline-end: 0');
  });

  it('lays the empty part of the target of a lone icon over the gap, and keeps the start edge of the first link', () => {
    const overlap = 'calc((var(--cck-breadcrumb-icon-size) - var(--cck-breadcrumb-target-size)) / 2)';
    const lone = `${LINK_LOOK}:is([aria-label], [aria-labelledby]):has(${LONE_ICON})`;
    expect(rule(lone)).toContain(`margin-inline-end: ${overlap}`);
    expect(rule(lone)).not.toContain('margin-inline-start');
    expect(rule(`.cck-breadcrumb__separator + .cck-breadcrumb__item > ${lone}`)).toContain(
      `margin-inline-start: ${overlap}`,
    );
  });

  it.each(['link:not(.cck-button, .cck-icon-button)', 'page'])(
    'cuts the %s to one line with an ellipsis, never wider than its row',
    (part) => {
      const block = all(`.cck-breadcrumb__${part}`);
      expect(block).toContain('white-space: nowrap');
      expect(block).toContain('text-overflow: ellipsis');
      expect(block).toContain('overflow: hidden');
      expect(block).toContain('max-inline-size: 100%');
    },
  );

  it('gives the link its colors, target size, hover and focus ring', () => {
    const link = all(LINK_LOOK);
    expect(link).toContain('color: var(--cck-breadcrumb-link-color)');
    expect(link).toContain('text-decoration: none');
    expect(link).toContain('min-block-size: var(--cck-breadcrumb-target-size)');
    expect(link).toContain('min-inline-size: var(--cck-breadcrumb-target-size)');
    expect(rule(`${LINK_LOOK}:hover`)).toContain('color: var(--cck-breadcrumb-link-hover-color)');
    const focus = rule(`${LINK_LOOK}:focus-visible`);
    expect(focus).toContain('outline: var(--cck-breadcrumb-focus-width) solid var(--cck-breadcrumb-focus-color)');
    expect(focus).toContain('outline-offset: var(--cck-breadcrumb-focus-offset)');
    expect(entryCss).toMatch(
      /forced-colors: active\)[^}]*\{[^}]*\.cck-breadcrumb__link:not\(\.cck-button, \.cck-icon-button\):focus-visible \{[^}]*outline-color: Highlight/,
    );
  });

  it('keeps a Button or IconButton rendered as the link out of the link look', () => {
    expect(all('.cck-breadcrumb__link')).not.toContain('color:');
    expect(rule('.cck-breadcrumb__link:hover')).toBe('');
    // The shared layout rule and its icon rule skip a Button too (display, overflow, icon size).
    expect(all('.cck-breadcrumb__link')).not.toContain('display');
    expect(all('.cck-breadcrumb__link > .cck-svg-icon:not([data-size])')).toBe('');
  });

  it('gives the page its color and weight', () => {
    const page = all('.cck-breadcrumb__page');
    expect(page).toContain('color: var(--cck-breadcrumb-page-color)');
    expect(page).toContain('font-weight: var(--cck-breadcrumb-page-font-weight)');
  });

  it('sizes the direct SvgIcon children per part', () => {
    for (const [part, token] of [
      ['separator', 'separator-icon-size'],
      ['ellipsis', 'ellipsis-icon-size'],
      ['link:not(.cck-button, .cck-icon-button)', 'icon-size'],
      ['page', 'icon-size'],
    ])
      expect(rule(`.cck-breadcrumb__${part} > .cck-svg-icon:not([data-size])`)).toContain(
        `font-size: var(--cck-breadcrumb-${token})`,
      );
  });

  it('uses only logical properties', () => {
    expect(entryCss).not.toMatch(/(?<![\w-])(?:(?:margin|padding)-)?(?:left|right|top|bottom|width|height)\s*:/);
  });
});
