import { describe, expect, it } from 'vitest';
import { declarationsOf, read, ref, selectorsOf, structureTokenOf, tokensCss } from './css-test-helpers';

const stylesCss = read('dist', 'styles.css');
const entryCss = read('dist', 'components', 'skeleton.css');
const scss = read('src', 'styles', 'components', '_skeleton.scss');
const rule = (selector: string): string => declarationsOf(entryCss, selector) ?? '';
const own = (name: string): string | undefined => structureTokenOf('.cck-skeleton', `skeleton-${name}`);

describe('skeleton output', () => {
  it.each(['styles.css', 'components/skeleton.css'])('puts the rules of dist/%s inside @layer cocokits', (name) => {
    const css = read('dist', name);
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(css).toContain('.cck-skeleton');
  });

  it('names only the root class with its own attributes', () => {
    const selectors = selectorsOf(entryCss).flatMap((list) => list.split(/,\s*/));
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) {
      expect(selector).toMatch(
        /^\.cck-skeleton(\[data-shape=(text|rectangle|circle)\]|\[data-animation=(pulse|wave)\]|\[hidden\])?$/,
      );
    }
    expect(stylesCss).toContain('.cck-skeleton[data-shape=circle]');
  });

  it('emits the tokens on the component class and never on :root', () => {
    expect(tokensCss).toContain('.cck-skeleton');
    const blocks = tokensCss.split('  }').filter((block) => block.includes(':root'));
    expect(blocks.join('')).not.toContain('--cck-skeleton');
  });

  it('has no hex, rgb, hsl or oklch color, no system color outside forced colors, no !important and no margin', () => {
    expect(scss).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(|!important|margin/i);
    // The compiled entry has no comments, so a word of one cannot read as a system color.
    const unforced = entryCss.replace(/@media \(forced-colors: active\) \{(?:[^{}]|\{[^{}]*\})*\}/g, '');
    expect(unforced).not.toMatch(
      /\b(?:(?:Canvas|Link|Visited|Active|Button|Highlight|Gray|Field|Mark|SelectedItem|AccentColor)Text|Canvas|Field|Mark|ButtonFace|ButtonBorder|Highlight|SelectedItem|AccentColor)\b/i,
    );
  });
});

describe('skeleton tokens', () => {
  it('reads each of its eight tokens, no other skeleton name, and declares each in tokens.css', () => {
    const source = JSON.parse(read('src', 'tokens', 'skeleton.tokens.json')) as {
      collections: { tokens: { name: string }[] }[];
    };
    const names = source.collections.flatMap(({ tokens }) => tokens.map(({ name }) => name));
    const reads = new Set([...entryCss.matchAll(/var\(--cck-skeleton-([\w-]+)/g)].map((match) => match[1]));
    expect(names).toHaveLength(8);
    expect([...reads].sort()).toEqual([...names].sort());
    for (const name of names) expect(own(name), name).toBeDefined();
  });

  it.each([
    ['bg', 'contrast-alpha-6'],
    ['wave-color', 'contrast-alpha-6'],
    ['radius', 'radius-sm'],
    ['circle-radius', 'radius-full'],
    ['circle-size', 'size-40'],
    ['rectangle-height', 'size-64'],
    ['pulse-opacity', 'opacity-50'],
  ])('%s aliases %s', (name, target) => {
    expect(own(name)).toBe(ref(target));
  });

  it('keeps one loop of the motion as a raw duration', () => {
    expect(own('motion-duration')).toBe('1.5s');
  });
});

describe('skeleton rules', () => {
  it('fills the root with the fill token, the radius and the full width', () => {
    const root = rule('.cck-skeleton');
    for (const line of [
      'box-sizing: border-box',
      'display: block',
      'inline-size: 100%',
      'background-color: var(--cck-skeleton-bg)',
      'border-radius: var(--cck-skeleton-radius)',
    ]) {
      expect(root).toContain(line);
    }
  });

  it('restates the native hidden with display none', () => {
    expect(rule('.cck-skeleton[hidden]')).toContain('display: none');
  });

  it('gives each shape its default size', () => {
    expect(rule('.cck-skeleton[data-shape=text]')).toContain('block-size: 1em');
    expect(rule('.cck-skeleton[data-shape=rectangle]')).toContain('block-size: var(--cck-skeleton-rectangle-height)');
    const circle = rule('.cck-skeleton[data-shape=circle]');
    expect(circle).toContain('flex-shrink: 0');
    expect(circle).toContain('inline-size: var(--cck-skeleton-circle-size)');
    expect(circle).toContain('aspect-ratio: 1');
    expect(circle).toContain('border-radius: var(--cck-skeleton-circle-radius)');
  });

  it('draws the wave as a gradient band parked outside the box', () => {
    const wave = rule('.cck-skeleton[data-animation=wave]');
    expect(wave).toContain('linear-gradient(90deg, transparent, var(--cck-skeleton-wave-color), transparent)');
    expect(wave).toContain('background-repeat: no-repeat');
  });

  it('animates only when the user has no reduced-motion preference', () => {
    const motion = entryCss.split('@media (prefers-reduced-motion: no-preference)')[1] ?? '';
    expect(motion).toMatch(
      /\[data-animation=pulse\] \{\s*animation: cck-skeleton-pulse var\(--cck-skeleton-motion-duration\) ease-in-out infinite/,
    );
    expect(motion).toMatch(
      /\[data-animation=wave\] \{\s*animation: cck-skeleton-wave var\(--cck-skeleton-motion-duration\) linear infinite/,
    );
    expect(entryCss).toContain('@keyframes cck-skeleton-pulse');
    expect(entryCss).toContain('opacity: var(--cck-skeleton-pulse-opacity)');
    expect(entryCss).toContain('@keyframes cck-skeleton-wave');
    expect(entryCss.split('@media (prefers-reduced-motion: no-preference)')[0]).not.toMatch(/\sanimation:/);
  });

  it('draws a border in a system color in forced colors only', () => {
    const forced = entryCss.split('@media (forced-colors: active)')[1] ?? '';
    expect(forced).toContain('border: 1px solid GrayText');
    expect(rule('.cck-skeleton')).not.toContain('border:');
  });

  it('uses only logical sizes, so a right-to-left page needs no rule of its own', () => {
    expect(scss).not.toMatch(/(^|[\s{;])(left|right|top|bottom|width|height)\s*:/);
  });
});
