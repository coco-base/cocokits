import { describe, expect, it } from 'vitest';
import {
  declarationsInList,
  declarationsOf,
  declarationsOfAll,
  outsideReducedMotion,
  read,
  reducedMotionBlocks,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

const css = read('dist', 'components', 'toast.css');
const CLOSE = '.cck-toast__close:not(.cck-button, .cck-icon-button)';
const ACTION = '.cck-toast__action:not(.cck-button, .cck-icon-button)';
// The placement in the grid applies to every action and close, a Button in the part included.
const PLACED_CLOSE = '.cck-toast__close';
const PLACED_ACTION = '.cck-toast__action';

describe('toast output', () => {
  it('puts the rules inside @layer cocokits and into the whole theme', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain('.cck-toast {');
  });

  it('emits the tokens on the toast and viewport classes and never on :root', () => {
    expect(tokensCss).toContain('.cck-toast {');
    expect(tokensCss).toContain('.cck-toast__viewport {');
    const blocks = tokensCss.split('  }').filter((block) => block.includes(':root'));
    expect(blocks.join('')).not.toContain('--cck-toast-');
  });

  it('draws the surface with the Popover values and sets no z-index', () => {
    const own = (name: string): string | undefined => structureTokenOf('.cck-toast', `toast-${name}`);
    expect(own('bg')).toBe('var(--cck-surface-1)');
    expect(own('border-color')).toBe('var(--cck-border-1)');
    expect(own('radius')).toBe('var(--cck-radius-lg)');
    expect(own('shadow')).toBe('var(--cck-shadow-lg)');
    expect(own('inline-size')).toBe('352px');
    expect(css).not.toContain('z-index');
    const rule = declarationsOf(css, '.cck-toast') ?? '';
    expect(rule).toContain(
      'inline-size: min(var(--cck-toast-inline-size), 100vw - 2 * var(--cck-toast-viewport-offset))',
    );
    expect(rule).toContain('background-color: var(--cck-toast-bg)');
  });

  it('aliases the type looks to the soft family colors, error to danger', () => {
    const own = (name: string): string | undefined => structureTokenOf('.cck-toast', `toast-${name}`);
    for (const [type, family] of [
      ['info', 'info'],
      ['success', 'success'],
      ['warning', 'warning'],
      ['error', 'danger'],
    ]) {
      expect(own(`${type}-bg`)).toBe(`var(--cck-${family}-container)`);
      expect(own(`${type}-border-color`)).toBe(`var(--cck-${family}-edge)`);
      expect(own(`${type}-text-color`)).toBe(`var(--cck-${family}-on-container)`);
      expect(declarationsOf(css, `.cck-toast[data-type=${type}]`)).toContain(
        `background-color: var(--cck-toast-${type}-bg)`,
      );
    }
  });

  it.each([
    { part: '.cck-toast', display: 'grid' },
    { part: '.cck-toast__viewport', display: 'flex' },
    { part: '.cck-toast__title', display: 'block' },
    { part: '.cck-toast__description', display: 'block' },
  ])('gives $part display $display and restates [hidden]', ({ part, display }) => {
    expect(declarationsOf(css, part)).toContain(`display: ${display}`);
    expect(declarationsOf(css, `${part}[hidden]`)).toContain('display: none');
  });

  it('aliases the icon size to Core / Size 16', () => {
    expect(structureTokenOf('.cck-toast', 'toast-icon-size')).toBe('var(--cck-size-16)');
  });

  it('draws the icon one text line high, centred, in the toast color, and restates [hidden]', () => {
    const rule = declarationsOf(css, '.cck-toast__icon') ?? '';
    expect(rule).toContain('box-sizing: border-box');
    expect(rule).toContain('display: flex');
    expect(rule).toContain('align-items: center');
    expect(rule).toContain('block-size: calc(var(--cck-toast-font-size) * var(--cck-toast-line-height))');
    expect(rule).toContain('color: inherit');
    expect(css).toMatch(/\.cck-toast__icon\[hidden\]\s*\{\s*display: none/);
    expect(declarationsOf(css, '.cck-toast__icon > .cck-svg-icon:not([data-size])')).toContain(
      'font-size: var(--cck-toast-icon-size)',
    );
  });

  it('gives a toast with an icon a leading column, with and without an action', () => {
    const withIcon = '.cck-toast:has(.cck-toast__icon)';
    expect(declarationsOf(css, withIcon)).toContain('grid-template-columns: auto minmax(33%, 1fr) auto auto');
    expect(declarationsOf(css, `${withIcon}:not(:has(.cck-toast__action))`)).toContain(
      'grid-template-columns: auto minmax(0, 1fr) auto',
    );
    expect(declarationsOf(css, '.cck-toast__icon')).toMatch(/grid-column: 1;\s*grid-row: 1/);
    expect(declarationsOf(css, `${withIcon} :is(.cck-toast__title, .cck-toast__description)`)).toContain(
      'grid-column: 2',
    );
    expect(declarationsOf(css, `${withIcon} ${PLACED_ACTION}`)).toContain('grid-column: 3');
    expect(declarationsOf(css, '.cck-toast')).toContain('grid-template-columns: minmax(33%, 1fr) auto auto');
  });

  it('gives the action a row of its own below the text in a viewport that makes the toast narrower than its size', () => {
    // 352px of the toast and 24px of offset at both sides.
    const media = '@media (max-width: 399.98px)';
    expect(css).toContain(media);
    const narrow = css.slice(css.indexOf(media));
    const withAction = '.cck-toast:has(.cck-toast__action)';
    expect(declarationsOf(narrow, withAction)).toContain('grid-template-columns: minmax(0, 1fr) auto;');
    expect(declarationsOf(narrow, `${withAction}:has(.cck-toast__icon)`)).toContain(
      'grid-template-columns: auto minmax(0, 1fr) auto;',
    );
    expect(declarationsOf(narrow, PLACED_ACTION)).toMatch(/grid-column: 1\/-1;\s*justify-self: start/);
    expect(declarationsOf(narrow, `.cck-toast:has(.cck-toast__icon) ${PLACED_ACTION}`)).toContain('grid-column: 2/-1');
    const both = '.cck-toast:has(.cck-toast__title):has(.cck-toast__description)';
    for (const selector of [PLACED_ACTION, `${both} ${PLACED_ACTION}`])
      expect(declarationsOfAll(narrow, selector), selector).toContain('grid-row: 4');
  });

  it('places the viewport on the edges its data-placement names', () => {
    const viewport = declarationsOf(css, '.cck-toast__viewport') ?? '';
    expect(viewport).toContain('position: fixed');
    expect(viewport).toContain('inset-block-end: var(--cck-toast-viewport-offset)');
    for (const placement of ['top-start', 'top-center', 'top-end', 'bottom-start', 'bottom-center', 'bottom-end']) {
      expect(css).toContain(`.cck-toast__viewport[data-placement=${placement}]`);
    }
    expect(css).toMatch(/\[data-placement=top-center\][^{]*\{[^}]*margin-inline: auto/);
    expect(css).toMatch(/\[data-placement=bottom-end\][^{]*\{[^}]*flex-direction: column-reverse/);
  });

  it('puts the description in the first row when there is no title', () => {
    expect(css).toMatch(/\.cck-toast:not\(:has\(\.cck-toast__title\)\) \.cck-toast__description\s*\{\s*grid-row: 1/);
  });

  it('spans the action and the close over two text rows, and keeps them in the only row of one', () => {
    const both = '.cck-toast:has(.cck-toast__title):has(.cck-toast__description)';
    for (const part of [PLACED_ACTION, PLACED_CLOSE]) {
      expect(declarationsOfAll(css, `${both} ${part}`)).toContain('grid-row: 1/span 2');
      expect(declarationsOf(css, part)).toMatch(/grid-row: 1;/);
    }
    expect(declarationsOf(css, PLACED_ACTION)).toMatch(/grid-column: 2;[^}]*align-self: center/);
    expect(declarationsOf(css, PLACED_CLOSE)).toContain('grid-column: -2/-1');
    expect(structureTokenOf('.cck-toast', 'toast-row-gap')).toBe('var(--cck-spacing-3)');
  });

  it('lets one element between the root and the parts give up its box', () => {
    const parts = '.cck-toast__icon, .cck-toast__title, .cck-toast__description, .cck-toast__action, .cck-toast__close';
    expect(declarationsOf(css, `.cck-toast > :not(${parts}, [hidden]):has(> :is(${parts}))`)).toContain(
      'display: contents',
    );
  });

  it.each([
    { rule: 'the typed text color', selector: '.cck-toast[data-type] :is(.cck-toast__title, .cck-toast__description)' },
    {
      rule: 'the icon column',
      selector: '.cck-toast:has(.cck-toast__icon) :is(.cck-toast__title, .cck-toast__description)',
    },
    { rule: 'the column count without an action', selector: '.cck-toast:not(:has(.cck-toast__action))' },
  ])('reaches the parts of both nestings with $rule', ({ selector }) => {
    expect(declarationsOf(css, selector)).not.toBeNull();
  });

  it('styles only a plain action and a plain close, 32 px and 24 px', () => {
    expect(declarationsOf(css, ACTION)).toContain('min-block-size: var(--cck-toast-action-height)');
    expect(declarationsOf(css, CLOSE)).toContain('min-block-size: var(--cck-toast-close-size)');
    expect(structureTokenOf('.cck-toast', 'toast-action-height')).toBe('var(--cck-control-sm)');
    expect(structureTokenOf('.cck-toast', 'toast-close-size')).toBe('var(--cck-size-24)');
    // A rule of a part that does not skip a Button only places it. The wrapper rule only names the parts, and a rule
    // with the part inside `:has(...)` alone does not style it.
    const rules = [...css.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{([^}]*)\}/g)];
    for (const part of ['action', 'close']) {
      const unskipped = new RegExp(`__${part}(?!:not\\(\\.cck-button, \\.cck-icon-button\\))`);
      const unguarded = rules.filter(
        ([, list]) => !list.includes(':has(> :is(') && unskipped.test(list.replace(/:has\([^()]*\)/g, '')),
      );
      expect(unguarded.length, part).toBeGreaterThan(0);
      const properties = unguarded.flatMap(([, , body]) =>
        body.split(';').flatMap((line) => line.split(':')[0].trim() || []),
      );
      expect(
        properties.filter((property) => !/^(grid-column|grid-row|align-self|justify-self)$/.test(property)),
        part,
      ).toEqual([]);
    }
    expect(css).toMatch(/\.cck-toast__close:not\(\.cck-button, \.cck-icon-button\)\[hidden\]\s*\{\s*display: none/);
  });

  it.each([
    ['action', ACTION],
    ['close', CLOSE],
  ])('fades a disabled plain %s, with no hover and no press look', (part, selector) => {
    const disabled = declarationsOf(css, `${selector}:disabled`) ?? '';
    expect(disabled).toContain(`opacity: var(--cck-toast-${part}-disabled-opacity)`);
    expect(disabled).toContain('cursor: not-allowed');
    expect(structureTokenOf('.cck-toast', `toast-${part}-disabled-opacity`)).toBe('var(--cck-opacity-50)');
    expect(css).toContain(`${selector}:hover:not(:disabled)`);
    expect(css).toContain(`${selector}:active:not(:disabled)`);
    const forced = css.split('@media (forced-colors: active)')[1] ?? '';
    expect(declarationsInList(forced, `${selector}:disabled`)).toMatch(/color: GrayText;\s*opacity: 1/);
  });

  it('runs its motion only without a reduced-motion preference, keyed on data-state', () => {
    const motion = reducedMotionBlocks(css).join('\n');
    expect(motion).toContain('.cck-toast[data-state=open]');
    expect(motion).toContain('.cck-toast[data-state=closed]');
    expect(structureTokenOf('.cck-toast', 'toast-enter-duration')).toBe('200ms');
    expect(structureTokenOf('.cck-toast', 'toast-exit-duration')).toBe('150ms');
    expect(outsideReducedMotion(css)).not.toMatch(/animation:|transition/);
  });

  it('is CanvasText with a Highlight ring in forced colors', () => {
    const forced = css.split('@media (forced-colors: active)')[1] ?? '';
    expect(forced).toContain('border-color: CanvasText');
    expect(forced).toContain('box-shadow: none');
    expect(forced).toContain('outline-color: Highlight');
  });
});
