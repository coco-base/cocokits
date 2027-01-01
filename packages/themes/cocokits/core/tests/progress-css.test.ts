import { describe, expect, it } from 'vitest';
import {
  declarationsOf,
  read,
  ref,
  selectorsOf,
  sizeTokenOf,
  structureTokenOf,
  tokenOf,
  tokensCss,
} from './css-test-helpers';

const stylesCss = read('dist', 'styles.css');
const entryCss = read('dist', 'components', 'progress.css');
const scss = read('src', 'styles', 'components', '_progress.scss');
const rule = (selector: string): string => declarationsOf(entryCss, selector) ?? '';
const own = (name: string): string | undefined => structureTokenOf('.cck-progress', `progress-${name}`);
const part = (name: string): string => `.cck-progress__${name}`;
const motion = (css: string): string => css.split('@media (prefers-reduced-motion: no-preference)').slice(1).join('');

describe('progress output', () => {
  it.each(['styles.css', 'components/progress.css'])('puts the rules of dist/%s inside @layer cocokits', (name) => {
    const css = read('dist', name);
    expect(css).toContain('@layer cocokits {');
    expect(css).toContain('.cck-progress');
  });

  it('registers the arc as a percentage outside the layer, once', () => {
    expect(entryCss.startsWith('@property --_progress-arc {')).toBe(true);
    expect(stylesCss.match(/@property --_progress-arc/g)).toHaveLength(1);
  });

  it('names only the Progress classes and its own attributes', () => {
    const selectors = selectorsOf(entryCss).flatMap((list) => list.split(/,\s*/));
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) {
      expect(selector).toMatch(/^\.cck-progress/);
      expect(selector).not.toMatch(/\.cck-(?!progress)/);
    }
  });

  it('emits the tokens on the component class and never on :root', () => {
    expect(tokensCss).toContain('.cck-progress[data-size=xs] {');
    expect(tokensCss).toContain('.cck-progress, .cck-progress[data-size=md] {');
    expect(tokensCss).toContain('.cck-progress, .cck-progress[data-speed=normal] {');
    const blocks = tokensCss.split('  }').filter((block) => block.includes(':root'));
    expect(blocks.join('')).not.toContain('--cck-progress');
  });

  it('restates the native hidden with display none', () => {
    expect(rule('.cck-progress[hidden]')).toContain('display: none');
  });

  it('gives the parts a display, so a custom element and a span match', () => {
    const css = declarationsOf(
      entryCss,
      `${part('track')},\n  ${part('indicator')},\n  ${part('label')},\n  ${part('value')}`,
    );
    expect(css).toContain('display: block');
  });
});

describe('progress sizes', () => {
  it.each([
    ['xs', 'size-2', 'size-16', 'size-2', 'spacing-3', 'text-xs', 'text-sm'],
    ['sm', 'size-4', 'size-48', 'size-4', 'spacing-3', 'text-xs', 'text-sm'],
    ['md', 'size-6', 'size-64', 'size-6', 'spacing-3', 'text-sm', 'text-md'],
    ['lg', 'size-8', 'size-80', 'size-8', 'spacing-4', 'text-sm', 'text-lg'],
  ])('size %s: bar %s, ring %s and %s, gap %s, value text %s, ring text %s', (mode, bar, ring, thick, gap, bt, ct) => {
    const at = (name: string): string | undefined => sizeTokenOf('.cck-progress', mode, `progress-${name}`);
    expect(at('track-height')).toBe(ref(bar));
    expect(at('circle-size')).toBe(ref(ring));
    expect(at('ring-thickness')).toBe(ref(thick));
    expect(at('gap')).toBe(ref(gap));
    for (const p of ['font-family', 'font-size', 'line-height', 'letter-spacing']) {
      expect(at(`value-${p}`), p).toBe(ref(`${bt}-${p}`));
      expect(at(`circle-value-${p}`), p).toBe(ref(`${ct}-${p}`));
    }
  });

  it.each([
    ['normal', '1.6s'],
    ['slow', '2.6s'],
    ['fast', '0.9s'],
  ])('speed %s lasts %s', (mode, duration) => {
    expect(tokenOf(`.cck-progress[data-speed=${mode}]`, 'progress-motion-duration')).toBe(duration);
  });

  it('holds the colors, the radius and the resting opacity in the structure', () => {
    expect(own('track-bg')).toBe(ref('surface-3'));
    expect(own('indicator-bg')).toBe(ref('color'));
    expect(own('track-radius')).toBe(ref('radius-full'));
    expect(own('label-text-color')).toBe(ref('text-1'));
    expect(own('value-text-color')).toBe(ref('text-2'));
    expect(own('idle-opacity')).toBe(ref('opacity-40'));
    expect(own('circle-value-font-weight')).toBe(ref('font-weight-semibold'));
  });
});

describe('progress bar', () => {
  it('draws the track with the height and the radius and clips the indicator', () => {
    const track = rule(part('track'));
    expect(track).toContain('block-size: var(--cck-progress-track-height)');
    expect(track).toContain('border-radius: var(--cck-progress-track-radius)');
    expect(track).toContain('background-color: var(--cck-progress-track-bg)');
    expect(track).toContain('overflow: hidden');
  });

  it('sizes the indicator by --progress-percent and rests full and dimmed without a value', () => {
    expect(rule(part('indicator'))).toContain('inline-size: var(--progress-percent, 0%)');
    expect(rule(part('indicator'))).toContain('background-color: var(--cck-progress-indicator-bg)');
    const waiting = rule(`${part('indicator')}[data-indeterminate]`);
    expect(waiting).toContain('inline-size: 100%');
    expect(waiting).toContain('opacity: var(--cck-progress-idle-opacity)');
  });

  it('puts the label and the value on the first row and the track below, or all on one row without a label', () => {
    const bar = '.cck-progress:where(:not([data-shape=circle]))';
    expect(rule(`${bar} > ${part('label')}`)).toContain('grid-area: 1/1');
    expect(rule(`${bar} > ${part('value')}`)).toContain('grid-area: 1/2');
    expect(rule(`${bar} > ${part('track')}`)).toContain('grid-area: 2/1/2/-1');
    expect(rule(`${bar}:not(:has(> ${part('label')})) > ${part('track')}`)).toContain('grid-row: 1');
  });

  it('caps the value column at half the root and wraps both texts, a long word too', () => {
    const bar = '.cck-progress:where(:not([data-shape=circle]))';
    expect(rule('.cck-progress')).toContain('grid-template-columns: minmax(0, 1fr) fit-content(50%)');
    for (const name of ['label', 'value']) {
      expect(rule(`${bar} > ${part(name)}`), name).toContain('overflow-wrap: anywhere');
    }
  });

  it('sets the value in tabular figures at the end', () => {
    const value = rule(part('value'));
    expect(value).toContain('font-variant-numeric: tabular-nums');
    expect(value).toContain('text-align: end');
  });
});

describe('progress circle', () => {
  const ring = '[data-shape=circle]';

  it('sets a ring without a label or a value in the middle of a line of text', () => {
    const alone = ':not(:has(> .cck-progress__label)):not(:has(> .cck-progress__value))';
    expect(rule(`.cck-progress${ring}${alone}`)).toContain(
      'vertical-align: calc((1cap - var(--cck-progress-circle-size)) / 2)',
    );
  });

  it('masks the track to a ring of the thickness token and sizes it by the circle size', () => {
    const track = rule(`${part('track')}${ring}`);
    expect(track).toContain('inline-size: var(--cck-progress-circle-size)');
    expect(track).toContain('var(--cck-progress-ring-thickness)');
    expect(track).toMatch(/mask: radial-gradient\(farthest-side,/);
  });

  it('keeps the opaque stop of the mask opaque for every track color', () => {
    const track = rule(`${part('track')}${ring}`);
    const mask = /mask: ([^;]*);/.exec(track)?.[1] ?? '';
    // A relative color takes the channels of the token and fixes the alpha, so no track color thins the done arc.
    expect(mask).toMatch(/, rgb\(from var\(--cck-progress-track-bg\) r g b ?\/ ?1\) calc\(/);
    expect(mask).not.toMatch(/#|\brgba?\(\s*[\d.]|\b(black|white|gray|grey|red|green|blue)\b|currentColor/i);
    // A `color` here would be inherited by the children of the indicator.
    expect(track).not.toMatch(/(?<![-\w])color:/);
  });

  it('draws the done part as a conic gradient of the registered arc', () => {
    const indicator = rule(`${part('indicator')}${ring}`);
    expect(indicator).toContain('conic-gradient(var(--cck-progress-indicator-bg) var(--_progress-arc), transparent 0)');
    expect(rule(part('indicator'))).toContain('--_progress-arc: var(--progress-percent, 0%)');
  });

  it('puts the value in the middle of the ring and the label under it', () => {
    expect(rule(`${part('value')}${ring}`)).toContain('grid-area: 1/1');
    expect(rule(`${part('value')}${ring}`)).toContain('var(--cck-progress-circle-value-font-size)');
    expect(rule(`${part('label')}${ring}`)).toContain('grid-area: 2/1');
  });

  it('shows no value on a 16px ring', () => {
    expect(rule(`.cck-progress[data-size=xs] > ${part('value')}${ring}`)).toContain('display: none');
  });

  it('rests an indeterminate ring as the full ring', () => {
    expect(rule(`${part('indicator')}${ring}[data-indeterminate]`)).toContain('--_progress-arc: 100%');
  });
});

describe('progress motion', () => {
  const moving = motion(entryCss);

  it('eases a change of the value, and only for a user who has not asked for reduced motion', () => {
    expect(entryCss).toMatch(
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.cck-progress__indicator \{\s*transition-property: inline-size, --_progress-arc;/,
    );
  });

  it('moves an indeterminate indicator with the speed token, per kind', () => {
    expect(moving).toContain('animation-duration: var(--cck-progress-motion-duration)');
    for (const name of ['cck-progress-bar-loop', 'cck-progress-bar-elastic', 'cck-progress-pulse']) {
      expect(moving).toContain(`@keyframes ${name}`);
    }
    for (const name of ['cck-progress-turn', 'cck-progress-swing']) expect(moving).toContain(`@keyframes ${name}`);
    for (const kind of ['loop', 'elastic', 'pulse']) expect(moving).toContain(`[data-animation=${kind}]`);
  });

  it('has no animation or transition outside the media queries', () => {
    const rest = entryCss.split('@media').reduce((css, block, i) => (i === 0 ? block : css), '');
    expect(rest).not.toMatch(/animation|transition|@keyframes/);
  });

  it('keeps the indeterminate end state without motion, at the resting opacity', () => {
    expect(rule(`${part('indicator')}[data-indeterminate]`)).toContain('opacity: var(--cck-progress-idle-opacity)');
  });
});

describe('progress forced colors and direction', () => {
  const forced = entryCss.split('@media (forced-colors: active)')[1] ?? '';

  const system = (selector: string): string => declarationsOf(forced, selector) ?? '';

  it('draws the track with Canvas and CanvasText and the done part with Highlight', () => {
    expect(system(part('track'))).toContain('outline: 1px solid CanvasText');
    expect(system(part('track'))).toContain('background-color: Canvas;');
    expect(system(part('indicator'))).toContain('background-color: Highlight');
  });

  it('keeps the ring gradient in system colors', () => {
    const indicator = system(`${part('indicator')}[data-shape=circle]`);
    expect(indicator).toContain('forced-color-adjust: none');
    expect(indicator).toContain('conic-gradient(Highlight var(--_progress-arc), Canvas 0)');
    expect(system(`${part('track')}[data-shape=circle]`)).not.toContain('CanvasText');
  });

  it('gives a resting indeterminate indicator full opacity, over the idle rule', () => {
    expect(system(`${part('indicator')}[data-indeterminate]`)).toContain('opacity: 1');
  });

  it('has no hover, focus, pressed or disabled look, and no physical direction', () => {
    expect(entryCss).not.toMatch(/:hover|:focus|:active|disabled|cursor/);
    expect(scss).not.toMatch(/(^|[\s{;])(left|right|top|bottom|width|height|margin-left|margin-right)\s*:/);
    expect(scss).not.toMatch(/padding-(left|right)|:dir\(rtl\)/);
  });
});
