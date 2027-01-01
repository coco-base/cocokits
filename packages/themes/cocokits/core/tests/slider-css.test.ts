import { describe, expect, it } from 'vitest';
import { declarationsOf, read, ref, selectorsOf, sizeTokenOf, structureTokenOf, tokensCss } from './css-test-helpers';

const css = read('dist', 'components', 'slider.css');
const scss = read('src', 'styles', 'components', '_slider.scss');
const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
const root = '.cck-slider';
const track = '> .cck-slider__track';
const thumb = `${track} > .cck-slider__thumb`;
const input = `${thumb} > .cck-slider__input`;
const vertical = `${root}[data-orientation=vertical]`;
const mark = `${track} > .cck-slider__marks > .cck-slider__mark`;
const disabled = `${root}:where([data-disabled], :has(${input}:disabled))`;

describe('slider output', () => {
  it('puts the rules inside @layer cocokits, in its entry and in the whole theme', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain(`${root} {`);
  });

  it('emits its tokens on the component class and never on :root', () => {
    expect(tokensCss).toContain(`${root}[data-size=sm] {`);
    expect(tokensCss).toContain(`${root}, ${root}[data-size=md] {`);
    const onRoot = tokensCss
      .split('  }')
      .filter((b) => b.includes(':root'))
      .join('');
    expect(onRoot).not.toContain('--cck-slider-');
  });

  it('sizes the track and the thumb per mode and holds the hit area in one token', () => {
    expect(sizeTokenOf(root, 'sm', 'slider-track-height')).toBe(ref('size-4'));
    expect(sizeTokenOf(root, 'md', 'slider-track-height')).toBe(ref('size-6'));
    expect(sizeTokenOf(root, 'lg', 'slider-track-height')).toBe(ref('size-8'));
    expect(sizeTokenOf(root, 'sm', 'slider-thumb-size')).toBe(ref('size-12'));
    expect(sizeTokenOf(root, 'md', 'slider-thumb-size')).toBe(ref('size-16'));
    expect(sizeTokenOf(root, 'lg', 'slider-thumb-size')).toBe(ref('size-20'));
    expect(structureTokenOf(root, 'slider-hit-size')).toBe(ref('size-24'));
    expect(structureTokenOf(root, 'slider-min-length')).toBe(ref('size-128'));
    expect(declarationsOf(css, '.cck-slider__track::before')).toContain('block-size: var(--cck-slider-hit-size)');
  });

  it('uses the thumb border color on-surface/3, not border/3 (contrast.test.ts holds it to 3:1)', () => {
    expect(structureTokenOf(root, 'slider-thumb-border-color')).toBe(ref('on-surface-3'));
    expect(structureTokenOf(root, 'slider-range-bg')).toBeDefined();
  });

  it('reads only its own tokens, every one in tokens.css, the geometry variables of the base, and its private ones', () => {
    const names = [...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))];
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      if (name.startsWith('--_')) expect(css, name).toContain(`${name}:`);
      else if (name.startsWith('--slider-')) {
        expect([
          '--slider-range-start',
          '--slider-range-end',
          '--slider-thumb-position',
          '--slider-mark-position',
        ]).toContain(name);
      } else {
        expect(name.startsWith('--cck-slider-'), name).toBe(true);
        expect(tokensCss, name).toContain(`${name}:`);
      }
    }
  });

  it('places the range and the thumb from the base variables', () => {
    const range = declarationsOf(css, '.cck-slider__range');
    expect(range).toContain('inset-inline-start: var(--slider-range-start)');
    expect(range).toContain('inset-inline-end: calc(100% - var(--slider-range-end))');
    expect(declarationsOf(css, '.cck-slider__thumb')).toContain('inset-inline-start: var(--slider-thumb-position)');
    expect(declarationsOf(css, `${vertical} ${thumb}`)).toContain('inset-block-end: var(--slider-thumb-position)');
    expect(declarationsOf(css, `${vertical} ${track} > .cck-slider__range`)).toContain(
      'inset-block-end: var(--slider-range-start)',
    );
  });

  it('centres the thumb and the marks on their position in a right-to-left text too', () => {
    expect(declarationsOf(css, '.cck-slider__thumb:dir(rtl)')).toContain('translate: 50% -50%');
    expect(declarationsOf(css, `${vertical} ${thumb}:dir(rtl)`)).toContain('translate: 50% 50%');
    expect(declarationsOf(css, '.cck-slider__mark:dir(rtl)::before')).toContain('translate: 50% -50%');
  });

  it('keeps a minimum length on the axis of each orientation', () => {
    expect(declarationsOf(css, root)).toContain('min-inline-size: var(--cck-slider-min-length)');
    expect(declarationsOf(css, vertical)).toContain('min-block-size: var(--cck-slider-min-length)');
    expect(declarationsOf(css, vertical)).toContain('min-inline-size: auto');
  });

  it('pads the root by half a thumb so a thumb at an end stays inside', () => {
    expect(declarationsOf(css, root)).toContain('padding-inline: calc(var(--cck-slider-thumb-size) / 2)');
    expect(declarationsOf(css, vertical)).toContain('padding-block: calc(var(--cck-slider-thumb-size) / 2)');
    expect(declarationsOf(css, vertical)).toContain('min-block-size: var(--cck-slider-min-length)');
    expect(declarationsOf(css, vertical)).toContain('block-size: 100%');
  });

  it('sets touch-action for the track by orientation and no pointer events on the input', () => {
    expect(declarationsOf(css, '.cck-slider__track')).toContain('touch-action: pan-y');
    expect(declarationsOf(css, `${vertical} ${track}`)).toContain('touch-action: pan-x');
    const native = declarationsOf(css, '.cck-slider__input');
    expect(native).toContain('pointer-events: none');
    expect(native).toContain('opacity: 0');
    expect(declarationsOf(css, root)).toContain('user-select: none');
  });

  it('restates [hidden] because the root sets display', () => {
    expect(declarationsOf(css, `${root}[hidden]`)).toContain('display: none');
    expect(declarationsOf(css, root)).toContain('display: inline-flex');
  });

  it('mixes the ink into the thumb on hover and press, only for an editable slider', () => {
    const layers = [...css.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{([^}]*color-mix\(in srgb, var\(--_fill\)[^}]*)\}/g)];
    const hover = layers.find((m) => m[1].includes(':hover'));
    const active = layers.find((m) => m[1].includes(':active'));
    expect(hover?.[2]).toContain('var(--cck-slider-hover-mix)');
    expect(active?.[2]).toContain('var(--cck-slider-active-mix)');
    for (const item of [hover?.[1], active?.[1]]) {
      expect(item).toMatch(/:not\([^)]*data-disabled[^)]*data-readonly/);
      expect(item).toContain('__thumb');
    }
  });

  it('shows an invalid slider on the track, the thumb border and the range, after touch or submit', () => {
    const selector = `${root}:where([data-invalid]):where([data-touched], [data-submitted])`;
    expect(declarationsOf(css, `${selector} ${thumb}`)).toContain('border-color: var(--cck-slider-invalid-color)');
    // At the lowest value the range is empty: the line around the track is what one sees.
    expect(declarationsOf(css, `${selector} ${track}`)).toContain(
      'outline: var(--cck-slider-thumb-border-width) solid var(--cck-slider-invalid-color)',
    );
    expect(declarationsOf(css, `${selector} ${track} > .cck-slider__range`)).toContain(
      'background-color: var(--cck-slider-invalid-color)',
    );
  });

  it('fades when disabled, also for a native fieldset[disabled], after the invalid rule', () => {
    expect(declarationsOf(css, disabled)).toContain('opacity: var(--cck-slider-disabled-opacity)');
    expect(declarationsOf(css, `${disabled} ${track}`)).toContain('cursor: not-allowed');
    expect(declarationsOf(css, `${disabled} ${thumb}`)).toContain('box-shadow: none');
    expect(css.indexOf(disabled)).toBeGreaterThan(css.indexOf('[data-invalid]'));
    expect(declarationsOf(forced, disabled)).toContain('opacity: 1');
    expect(tokensCss).not.toMatch(/--cck-slider-[\w-]*disabled-(bg|border-color|color)\b/);
  });

  it('rings the focus on :focus-visible of the native input, also in forced colors', () => {
    expect(css).toMatch(
      /__thumb:has\(> \.cck-slider__input:focus-visible\)\s*\{\s*outline: var\(--cck-slider-focus-width\)/,
    );
    expect(forced).toContain('outline-color: Highlight');
  });

  it('gives forced colors the range, the track, the thumb, the disabled state and the focus system colors', () => {
    for (const color of ['Highlight', 'CanvasText', 'ButtonFace', 'ButtonText', 'GrayText']) {
      expect(forced).toContain(color);
    }
  });

  it('holds the mark tokens: dot, in-range dot, label gap and the text-xs label style', () => {
    expect(structureTokenOf(root, 'slider-mark-size')).toBe(ref('size-2'));
    expect(structureTokenOf(root, 'slider-mark-color')).toBe(ref('on-surface-4'));
    expect(structureTokenOf(root, 'slider-mark-in-range-color')).toBeDefined();
    expect(structureTokenOf(root, 'slider-mark-label-gap')).toBe(ref('spacing-2'));
    expect(structureTokenOf(root, 'slider-mark-label-color')).toBe(ref('text-2'));
    for (const name of ['font-family', 'font-size', 'line-height', 'letter-spacing', 'font-weight']) {
      expect(structureTokenOf(root, `slider-mark-label-${name}`), name).toBeDefined();
    }
  });

  it('draws the marks over the track and each mark at its position, dot on the centre line', () => {
    const marks = declarationsOf(css, '.cck-slider__marks');
    expect(marks).toContain('position: absolute');
    expect(marks).toContain('inset: 0');
    expect(marks).not.toContain('pointer-events: none');
    expect(marks).not.toContain('z-index');
    const mark = declarationsOf(css, '.cck-slider__mark');
    expect(mark).toContain('inset-inline-start: var(--slider-mark-position)');
    expect(mark).toContain('white-space: nowrap');
    expect(mark).toContain('color: var(--cck-slider-mark-label-color)');
    expect(declarationsOf(css, '.cck-slider__mark::before')).toContain('inline-size: var(--cck-slider-mark-size)');
    expect(declarationsOf(css, '.cck-slider__mark::before')).toContain(
      'background-color: var(--cck-slider-mark-color)',
    );
    expect(declarationsOf(css, '.cck-slider__mark[data-in-range]::before')).toContain(
      'background-color: var(--cck-slider-mark-in-range-color)',
    );
    expect(declarationsOf(css, '.cck-slider__mark[hidden]')).toContain('display: none');
  });

  it('puts a label half a thumb and the gap below the centre line, and keeps that room in the root', () => {
    const room = 'calc(var(--cck-slider-thumb-size) / 2 + var(--cck-slider-mark-label-gap))';
    expect(declarationsOf(css, '.cck-slider__mark')).toContain(`padding-block-start: ${room}`);
    expect(
      declarationsOf(css, `${root}:not([data-orientation=vertical]):has(.cck-slider__mark:not(:empty))`),
    ).toContain('padding-block-end:');
    expect(declarationsOf(css, `${vertical} ${mark}`)).toContain(`padding-inline-start: ${room}`);
    expect(declarationsOf(css, `${vertical} ${mark}`)).toContain('inset-block-end: var(--slider-mark-position)');
  });

  it('paints the thumbs above the marks whatever the source order', () => {
    expect(declarationsOf(css, '.cck-slider__thumb')).toContain('z-index: 1');
  });

  it('gives the marks system colors in forced colors', () => {
    expect(declarationsOf(forced, `${root} ${mark}::before`)).toContain('CanvasText');
    expect(declarationsOf(forced, `${root} ${mark}[data-in-range]::before`)).toContain('HighlightText');
    expect(declarationsOf(forced, `${root} ${mark}`)).toContain('color: CanvasText');
  });

  it('transitions only named properties and only inside no-preference', () => {
    const withoutMotion = css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n {2}\}\n/g, '');
    expect(withoutMotion).not.toContain('transition');
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(css).not.toMatch(/transition(-property)?: all/);
  });

  it('starts every selector with a CocoKits class and joins parts with child combinators only', () => {
    for (const selector of selectorsOf(css)) {
      const flat = selector.replace(/\([^()]*(?:\([^()]*(?:\([^()]*\)[^()]*)*\)[^()]*)*\)/g, '()');
      for (const part of flat.split(',')) {
        const tokens = part.trim().split(/\s+/);
        expect(tokens[0], selector).toMatch(/^\.cck-/);
        tokens.forEach((token, index) => {
          if (index % 2 === 1) expect(token, selector).toMatch(/^[>~+]$/);
        });
      }
    }
  });

  it('uses no physical property, no !important, no color literal and no text content', () => {
    expect(scss).not.toMatch(
      /(^|[\s{;])(left|right|top|bottom|width|height|min-width|min-height|margin-left|margin-right|padding-left|padding-right)\s*:/,
    );
    expect(css).not.toContain('!important');
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|oklch\(/i);
    expect(css).not.toMatch(/content: "[^"]/);
  });
});
