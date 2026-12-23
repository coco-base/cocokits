import { describe, expect, it } from 'vitest';
import { declarationsOf, read, ref, selectorsOf, sizeTokenOf, structureTokenOf, tokensCss } from './css-test-helpers';

const stylesCss = read('dist', 'styles.css');
const entryCss = read('dist', 'components', 'alert.css');
const scss = read('src', 'styles', 'components', '_alert.scss');
const rule = (selector: string): string => declarationsOf(entryCss, selector) ?? '';
const own = (name: string): string | undefined => structureTokenOf('.cck-alert', `alert-${name}`);
const PARTS = ['icon', 'content', 'title', 'description', 'actions'];

describe('alert output', () => {
  it.each(['styles.css', 'components/alert.css'])('puts the rules of dist/%s inside @layer cocokits', (name) => {
    const css = read('dist', name);
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(css).toContain('.cck-alert');
  });

  it('names only the six part classes, its own attributes and the direct children it places', () => {
    const selectors = selectorsOf(entryCss).flatMap((list) => list.split(/,\s*/));
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) {
      expect(selector).toMatch(
        /^\.cck-alert(\[data-variant=(soft|solid|outline)\]|\[hidden\]|__(icon|content|title|description|actions)(\[hidden\]| > \.cck-svg-icon:not\(\[data-size\]\))?| > \.cck-alert__actions|:has\(> \.cck-alert__actions:not\(\[hidden\]\)\)|__content > \.cck-alert__actions)?$/,
      );
    }
  });

  it('emits the alert tokens on the component class and never on :root', () => {
    expect(tokensCss).toContain('.cck-alert[data-size=sm] {');
    expect(tokensCss).toContain('.cck-alert, .cck-alert[data-size=md] {');
    const blocks = tokensCss.split('  }').filter((block) => block.includes(':root'));
    expect(blocks.join('')).not.toContain('--cck-alert');
  });

  it('restates the native hidden on every part that gets a display', () => {
    for (const part of ['', ...PARTS.filter((p) => p !== 'title').map((p) => `__${p}`)]) {
      expect(rule(`.cck-alert${part}[hidden]`), part).toContain('display: none');
    }
  });
});

describe('alert sizes', () => {
  // Padding block and inline, gap, content gap, actions gap and margin, icon, text per size.
  it.each([
    ['sm', ['spacing-4', 'spacing-5', 'spacing-4', 'spacing-2', 'spacing-4', 'spacing-4', 'size-16'], 'text-xs'],
    ['md', ['spacing-5', 'spacing-6', 'spacing-5', 'spacing-3', 'spacing-4', 'spacing-5', 'size-16'], 'text-sm'],
    ['lg', ['spacing-6', 'spacing-7', 'spacing-5', 'spacing-3', 'spacing-5', 'spacing-5', 'size-20'], 'text-sm'],
  ])('size %s: the spacing, the icon and the text scale', (mode, values, text) => {
    const names = [
      'padding-block',
      'padding-inline',
      'gap',
      'content-gap',
      'actions-gap',
      'actions-margin',
      'icon-size',
    ];
    const at = (name: string): string | undefined => sizeTokenOf('.cck-alert', mode, `alert-${name}`);
    names.forEach((name, index) => {
      expect(at(name), name).toBe(ref(values[index]));
    });
    for (const part of ['font-family', 'font-size', 'line-height', 'letter-spacing']) {
      expect(at(part), part).toBe(ref(`${text}-${part}`));
    }
  });

  it('reads the size tokens on the root', () => {
    const root = rule('.cck-alert');
    for (const line of [
      'padding-block: var(--cck-alert-padding-block)',
      'padding-inline: var(--cck-alert-padding-inline)',
      'gap: var(--cck-alert-gap)',
      'font-size: var(--cck-alert-font-size)',
      'border-radius: var(--cck-alert-radius)',
      'box-sizing: border-box',
      'align-items: flex-start',
      'display: flex',
    ]) {
      expect(root).toContain(line);
    }
  });
});

describe('alert variants and color', () => {
  it('takes the corner from radius-lg, the border from border-width-1 and the title weight from medium', () => {
    expect(own('radius')).toBe(ref('radius-lg'));
    expect(own('border-width')).toBe(ref('border-width-1'));
    expect(own('title-font-weight')).toBe(ref('font-weight-medium'));
    expect(rule('.cck-alert__title')).toContain('font-weight: var(--cck-alert-title-font-weight)');
  });

  it('takes the description weight from regular', () => {
    expect(own('description-font-weight')).toBe(ref('font-weight-regular'));
    expect(rule('.cck-alert__description')).toContain('font-weight: var(--cck-alert-description-font-weight)');
  });

  it('keeps the text style of the current size on a title in any element, a heading included', () => {
    const title = rule('.cck-alert__title');
    for (const part of ['font-family', 'font-size', 'line-height', 'letter-spacing']) {
      expect(title, part).toContain(`${part}: var(--cck-alert-${part})`);
    }
    expect(title).toContain('margin: 0');
  });

  it('takes no margin from the element of the description', () => {
    expect(rule('.cck-alert__description')).toContain('margin: 0');
  });

  it.each([
    ['soft', 'container', 'on-container'],
    ['solid', 'color', 'on-color'],
  ])('fills %s with the Active Color pair %s and %s', (variant, bg, text) => {
    expect(own(`${variant}-bg`)).toBe(ref(bg));
    expect(own(`${variant}-text-color`)).toBe(ref(text));
    const declarations = rule(`.cck-alert[data-variant=${variant}]`);
    expect(declarations).toContain(`background-color: var(--cck-alert-${variant}-bg)`);
    expect(declarations).toContain(`color: var(--cck-alert-${variant}-text-color)`);
  });

  it('draws outline as a border in the edge color with no fill', () => {
    expect(own('outline-border-color')).toBe(ref('edge'));
    expect(own('outline-text-color')).toBe(ref('on-container'));
    const declarations = rule('.cck-alert[data-variant=outline]');
    expect(declarations).toContain('border-color: var(--cck-alert-outline-border-color)');
    expect(declarations).toContain('color: var(--cck-alert-outline-text-color)');
    expect(declarations).not.toContain('background');
  });

  it('reads every color from the Active Color family, so all seven colors need no rule of their own', () => {
    expect(entryCss).not.toContain('data-cck-color');
    expect(tokensCss).toContain('[data-cck-color=success]');
  });

  it('has no hover, focus, pressed or disabled look and no pointer cursor', () => {
    expect(entryCss).not.toMatch(/:hover|:focus|:active|disabled|cursor/);
  });
});

describe('alert parts', () => {
  it('sizes the icon part to one text line and a direct SvgIcon child to the icon token', () => {
    const icon = rule('.cck-alert__icon');
    expect(icon).toContain('flex-shrink: 0');
    expect(icon).toContain('block-size: calc(var(--cck-alert-font-size) * var(--cck-alert-line-height))');
    expect(rule('.cck-alert__icon > .cck-svg-icon:not([data-size])')).toContain(
      'font-size: var(--cck-alert-icon-size)',
    );
  });

  it('makes the content a shrinkable column with the content gap', () => {
    const content = rule('.cck-alert__content');
    expect(content).toContain('flex-direction: column');
    expect(content).toContain('gap: var(--cck-alert-content-gap)');
    expect(content).toContain('min-inline-size: 0');
    expect(content).toContain('flex: 1 1 auto');
  });

  it('wraps the actions row and places it under the text or at the end', () => {
    const actions = rule('.cck-alert__actions');
    expect(actions).toContain('flex-wrap: wrap');
    expect(actions).toContain('gap: var(--cck-alert-actions-gap)');
    expect(rule('.cck-alert__content > .cck-alert__actions')).toContain(
      'margin-block-start: calc(var(--cck-alert-actions-margin) - var(--cck-alert-content-gap))',
    );
    const end = rule('.cck-alert > .cck-alert__actions');
    expect(end).toContain('flex-shrink: 0');
    expect(end).not.toContain('block-size');
    expect(rule('.cck-alert:has(> .cck-alert__actions:not([hidden]))')).toContain('align-items: center');
  });

  it('keeps the border in forced colors only', () => {
    const forced = entryCss.split('@media (forced-colors: active)')[1] ?? '';
    expect(forced).toContain('border-color: CanvasText');
    expect(stylesCss).toContain('.cck-alert');
  });

  it('uses only logical sizes and spacing, so a right-to-left page needs no rule of its own', () => {
    expect(scss).not.toMatch(/(^|[\s{;])(left|right|top|bottom|width|height|margin-left|margin-right)\s*:/);
    expect(scss).not.toMatch(/padding-(left|right)|:dir\(rtl\)/);
  });
});
