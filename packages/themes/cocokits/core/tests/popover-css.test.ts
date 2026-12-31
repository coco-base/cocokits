import { describe, expect, it } from 'vitest';
import {
  declarationsOf,
  outsideReducedMotion,
  read,
  reducedMotionBlocks,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

const css = read('dist', 'components', 'popover.css');
/** The plain Close: a Button or an IconButton used as Close keeps its own look. */
const CLOSE = '.cck-popover__close:not(.cck-button, .cck-icon-button)';

describe('popover output', () => {
  it('puts the rules inside @layer cocokits and into the whole theme', () => {
    expect(css.replace(/^@property --side-offset \{[^}]*\}\n/, '').startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain('.cck-popover__content {');
  });

  it('emits the tokens on the content class and never on :root', () => {
    expect(tokensCss).toContain('.cck-popover__content {');
    const blocks = tokensCss.split('  }').filter((block) => block.includes(':root'));
    expect(blocks.join('')).not.toContain('--cck-popover-');
  });

  it('reads the surface, the offset and the available height from tokens and the positioning module', () => {
    const rule = declarationsOf(css, '.cck-popover__content') ?? '';
    for (const line of [
      '--side-offset: var(--cck-popover-side-offset)',
      'background-color: var(--cck-popover-bg)',
      'border-radius: var(--cck-popover-radius)',
      'box-shadow: var(--cck-popover-shadow)',
      'max-block-size: var(--available-height, none)',
    ]) {
      expect(rule).toContain(line);
    }
  });

  it('leaves the placement to the positioning module', () => {
    const rule = declarationsOf(css, '.cck-popover__content') ?? '';
    expect(rule).not.toMatch(/(^|[\s;])(position|inset|top|left|right|bottom|transform)\s*:/);
  });

  it('restates [hidden] because the content sets display', () => {
    expect(css).toMatch(/\.cck-popover__content\[hidden\]\s*\{\s*display: none/);
  });

  it('runs its motion only without a reduced-motion preference, keyed on data-state', () => {
    // `state.transition` emits a reduced-motion block per include, so the motion is in one of many blocks.
    const motion = reducedMotionBlocks(css).join('\n');
    expect(motion).toContain('.cck-popover__content[data-state=open]');
    expect(motion).toContain('.cck-popover__content[data-state=closed]');
    expect(outsideReducedMotion(css)).not.toMatch(/animation:|transition/);
  });

  it('slides from the physical side, the same in right-to-left', () => {
    expect(declarationsOf(css, '.cck-popover__content[data-side=left]')).toContain(
      '--cck-popover-slide-x: var(--cck-popover-motion-distance)',
    );
    expect(declarationsOf(css, '.cck-popover__content[data-side=right]')).toContain(
      '--cck-popover-slide-x: calc(-1 * var(--cck-popover-motion-distance))',
    );
    expect(css).not.toMatch(/data-side=(left|right|start|end)\]:dir/);
  });

  it('is CanvasText with a Highlight ring in forced colors', () => {
    const forced = css.split('@media (forced-colors: active)')[1] ?? '';
    expect(forced).toContain('border-color: CanvasText');
    expect(forced).toContain('outline-color: Highlight');
  });

  it('styles the Title and Description from their tokens with no margin', () => {
    const title = declarationsOf(css, '.cck-popover__title') ?? '';
    for (const line of [
      'margin: 0',
      'color: var(--cck-popover-title-color)',
      'font-family: var(--cck-popover-title-font-family)',
      'font-size: var(--cck-popover-title-font-size)',
      'font-weight: var(--cck-popover-title-font-weight)',
      'line-height: var(--cck-popover-title-line-height)',
      'letter-spacing: var(--cck-popover-title-letter-spacing)',
    ]) {
      expect(title).toContain(line);
    }
    const description = declarationsOf(css, '.cck-popover__description') ?? '';
    expect(description).toContain('margin: 0');
    expect(description).toContain('color: var(--cck-popover-description-color)');
  });

  it('emits the Title and Description tokens on the content class', () => {
    expect(tokensCss).toContain('--cck-popover-title-color');
    expect(tokensCss).toContain('--cck-popover-description-color');
  });

  it('gives the Title and Description CanvasText in forced colors and styles no Anchor', () => {
    const forced = css.split('@media (forced-colors: active)')[1] ?? '';
    expect(forced).toMatch(/\.cck-popover__title,\s*\.cck-popover__description\s*\{\s*color: CanvasText/);
    expect(css).not.toContain('.cck-popover__anchor');
  });

  it('leaves the trigger and its focus ring to the author', () => {
    expect(css).not.toContain('.cck-popover__trigger');
  });

  it('styles only a plain Close, so a Button or an IconButton used as Close keeps its own padding, border and font', () => {
    const rule = declarationsOf(css, CLOSE) ?? '';
    expect(rule).toContain('padding:');
    expect(rule).toContain('border:');
    expect(rule).toContain('font: inherit');
    expect(css).not.toMatch(/__close(?!:not\(\.cck-button, \.cck-icon-button\))/);
  });

  it('restates [hidden] on the arrow and the description, which set a display', () => {
    expect(css).toMatch(/\.cck-popover__arrow\[hidden\]\s*\{\s*display: none/);
    expect(css).toMatch(/\.cck-popover__description\[hidden\]\s*\{\s*display: none/);
  });

  it('fades a disabled plain Close, with no hover and no press look', () => {
    const disabled = declarationsOf(css, `${CLOSE}:disabled`) ?? '';
    expect(disabled).toContain('opacity: var(--cck-popover-close-disabled-opacity)');
    expect(disabled).toContain('cursor: not-allowed');
    expect(structureTokenOf('.cck-popover__content', 'popover-close-disabled-opacity')).toBe('var(--cck-opacity-50)');
    expect(css).toContain(`${CLOSE}:hover:not(:disabled)`);
    expect(css).toContain(`${CLOSE}:active:not(:disabled)`);
    const forced = css.split('@media (forced-colors: active)')[1] ?? '';
    expect(declarationsOf(forced, `${CLOSE}:disabled`)).toMatch(/color: GrayText;\s*opacity: 1/);
  });

  it('lays the plain Close out as an inline flex box and restates [hidden] after it', () => {
    expect(declarationsOf(css, CLOSE)).toContain('display: inline-flex');
    expect(css).toMatch(/\.cck-popover__close:not\(\.cck-button, \.cck-icon-button\)\[hidden\]\s*\{\s*display: none/);
    expect(css.indexOf(`${CLOSE}[hidden]`)).toBeGreaterThan(css.indexOf(`${CLOSE} {`));
  });
});
