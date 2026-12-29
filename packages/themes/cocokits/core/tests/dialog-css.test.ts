import { describe, expect, it } from 'vitest';
import {
  declarationsInList,
  declarationsOf,
  outsideReducedMotion,
  read,
  reducedMotionBlocks,
  selectorsOf,
  specificity,
  splitSelectorList,
  structureTokenOf,
  subjectOf,
  tokensCss,
} from './css-test-helpers';

const css = read('dist', 'components', 'dialog.css');
/** The plain Close: a Button or an IconButton used as Close keeps its own look. */
const CLOSE = '.cck-dialog__close:not(.cck-button, .cck-icon-button)';
/** A wrapper of the author (a form) that holds the Body or the Footer. */
const WRAPPER = '.cck-dialog__content > :has(> .cck-dialog__body, > .cck-dialog__footer)';
/** The room the Body keeps around its controls, so its scroll box does not cut a focus ring. */
const ROOM = 'calc(var(--cck-dialog-focus-width) + var(--cck-dialog-focus-offset))';

describe('dialog output', () => {
  it('puts the rules inside @layer cocokits and into the whole theme', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain('.cck-dialog__content {');
  });

  it('emits the tokens on the content class and never on :root', () => {
    expect(tokensCss).toContain('.cck-dialog__content {');
    const blocks = tokensCss.split('  }').filter((block) => block.includes(':root'));
    expect(blocks.join('')).not.toContain('--cck-dialog-');
  });

  it('reads the surface from tokens', () => {
    const rule = declarationsOf(css, '.cck-dialog__content') ?? '';
    for (const line of [
      'background-color: var(--cck-dialog-bg)',
      'border-radius: var(--cck-dialog-radius)',
      'box-shadow: var(--cck-dialog-shadow)',
      'max-inline-size: var(--cck-dialog-max-inline-size)',
    ]) {
      expect(rule).toContain(line);
    }
  });

  it('draws the backdrop from a token, on the pseudo-element of the content', () => {
    const rule = declarationsOf(css, '.cck-dialog__content::backdrop') ?? '';
    expect(rule).toContain('background-color: var(--cck-dialog-backdrop-bg)');
  });

  it('leaves the centring to the user agent', () => {
    const rule = declarationsOf(css, '.cck-dialog__content') ?? '';
    expect(rule).not.toMatch(/(^|[\s;])(position|inset|top|left|right|bottom|transform|margin)\s*:/);
  });

  it('shows the flex layout only while the dialog is open, so a closed one stays hidden', () => {
    expect(declarationsOf(css, '.cck-dialog__content') ?? '').not.toContain('display:');
    expect(declarationsOf(css, '.cck-dialog__content[open]') ?? '').toContain('display: flex');
  });

  it('runs its motion, backdrop included, only without a reduced-motion preference, keyed on data-state', () => {
    // `state.transition` emits a reduced-motion block per include, so the motion is in one of many blocks.
    const motion = reducedMotionBlocks(css).join('\n');
    expect(motion).toContain('.cck-dialog__content[data-state=open]');
    expect(motion).toContain('.cck-dialog__content[data-state=closed]');
    expect(motion).toContain('.cck-dialog__content[data-state=open]::backdrop');
    expect(motion).toContain('.cck-dialog__content[data-state=closed]::backdrop');
    expect(outsideReducedMotion(css)).not.toMatch(/animation:|transition/);
  });

  it('is CanvasText with a Highlight ring in forced colors', () => {
    const forced = css.split('@media (forced-colors: active)')[1] ?? '';
    expect(forced).toContain('border-color: CanvasText');
    expect(forced).toContain('outline-color: Highlight');
  });

  it('gives the title of a header the free inline space, so what follows it sits at the header end', () => {
    const rule = declarationsOf(css, '.cck-dialog__header > .cck-dialog__title') ?? '';
    expect(rule).toContain('flex: 1 1 auto');
    expect(rule).toContain('min-inline-size: 0');
    // A title outside a header is in the column of the content, where a flex value would stretch it in height.
    expect(declarationsOf(css, '.cck-dialog__title') ?? '').not.toContain('flex:');
  });

  it('leaves the trigger and its focus ring to the author', () => {
    expect(css).not.toContain('.cck-dialog__trigger');
  });

  it('styles only a plain Close, so a Button or an IconButton used as Close keeps its own padding, border and font', () => {
    const rule = declarationsOf(css, CLOSE) ?? '';
    expect(rule).toContain('padding:');
    expect(rule).toContain('border:');
    expect(rule).toContain('font: inherit');
    expect(css).not.toMatch(/__close(?!:not\(\.cck-button, \.cck-icon-button\))/);
  });

  it('restates [hidden] on the content, after its open layout, and on the parts that set a display', () => {
    expect(css).toMatch(/\.cck-dialog__content\[hidden\]\s*\{\s*display: none/);
    expect(css.indexOf('.cck-dialog__content[hidden]')).toBeGreaterThan(css.indexOf('.cck-dialog__content[open]'));
    expect(css).toMatch(
      /\.cck-dialog__header\[hidden\],\s*\.cck-dialog__body\[hidden\],\s*\.cck-dialog__footer\[hidden\]\s*\{\s*display: none/,
    );
    expect(css).toMatch(/\.cck-dialog__description\[hidden\]\s*\{\s*display: none/);
  });

  it('fades a disabled plain Close, with no hover and no press look', () => {
    const disabled = declarationsOf(css, `${CLOSE}:disabled`) ?? '';
    expect(disabled).toContain('opacity: var(--cck-dialog-close-disabled-opacity)');
    expect(disabled).toContain('cursor: not-allowed');
    expect(structureTokenOf('.cck-dialog__content', 'dialog-close-disabled-opacity')).toBe('var(--cck-opacity-50)');
    expect(css).toContain(`${CLOSE}:hover:not(:disabled)`);
    expect(css).toContain(`${CLOSE}:active:not(:disabled)`);
    const forced = css.split('@media (forced-colors: active)')[1] ?? '';
    expect(declarationsOf(forced, `${CLOSE}:disabled`)).toMatch(/color: GrayText;\s*opacity: 1/);
  });

  it('lays the plain Close out as an inline flex box and restates [hidden] after it', () => {
    expect(declarationsOf(css, CLOSE)).toContain('display: inline-flex');
    expect(css).toMatch(/\.cck-dialog__close:not\(\.cck-button, \.cck-icon-button\)\[hidden\]\s*\{\s*display: none/);
    expect(css.indexOf(`${CLOSE}[hidden]`)).toBeGreaterThan(css.indexOf(`${CLOSE} {`));
  });

  it('stretches a wrapper of the author that holds the Body or the Footer, as a column that can shrink', () => {
    const rule = declarationsOf(css, WRAPPER) ?? '';
    for (const line of [
      'display: flex',
      'flex-direction: column',
      'align-self: stretch',
      'flex: 1 1 auto',
      'min-block-size: 0',
    ])
      expect(rule, line).toContain(line);
    expect(rule).not.toContain('gap:');
    expect(css).toMatch(
      /\.cck-dialog__content > :has\(> \.cck-dialog__body, > \.cck-dialog__footer\)\[hidden\]\s*\{\s*display: none/,
    );
    expect(css).not.toMatch(/(^|[\s,>(])form\b/);
  });

  it('scrolls the Body when the content reaches its maximum height, with room for a focus ring at its edges', () => {
    const rule = declarationsOf(css, '.cck-dialog__body') ?? '';
    expect(rule).toContain('flex: 1 1 auto');
    expect(rule).toContain('min-block-size: 0');
    expect(rule).toContain('overflow: auto');
    // The padding and the negative margin cancel out: the text keeps its place, the scroll box grows by the room.
    expect(rule).toContain(`--_room: ${ROOM}`);
    expect(rule).toContain('padding: var(--_room)');
    expect(rule).toContain('margin: calc(-1 * var(--_room))');
  });

  describe('placement', () => {
    const at = (placement: string): string => `.cck-dialog__content[open][data-placement=${placement}]`;
    // The rule of one placement: its own declarations and those of the rule it shares with its pair.
    const ruleOf = (placement: string): string =>
      `${declarationsOf(css, at(placement)) ?? ''}${declarationsInList(css, at(placement)) ?? ''}`;
    const DOCKED = [
      ['start', ['margin-inline: 0 auto', 'margin-block: 0'], 'border-inline-end-width', '100%'],
      ['end', ['margin-inline: auto 0', 'margin-block: 0'], 'border-inline-start-width', '100%'],
      ['top', ['margin-block: 0 auto', 'margin-inline: 0'], 'border-block-end-width', 'fit-content'],
      ['bottom', ['margin-block: auto 0', 'margin-inline: 0'], 'border-block-start-width', 'fit-content'],
    ] as const;

    it.each(DOCKED)('docks %s with margins, no radius and one border side', (placement, margins, side, block) => {
      const rule = ruleOf(placement);
      for (const line of margins) expect(rule, line).toContain(line);
      expect(rule).toContain('border-radius: 0');
      expect(rule).toContain('border-width: 0');
      expect(rule).toContain(`${side}: var(--cck-dialog-border-width)`);
      expect(rule).toContain(`block-size: ${block}`);
      expect(rule).not.toMatch(/(^|[\s;])(position|inset|transform)\s*:/);
    });

    it('fills the height at start and end, and the width at top and bottom', () => {
      for (const placement of ['start', 'end']) {
        const rule = ruleOf(placement);
        expect(rule).toContain('inline-size: calc(100% - var(--cck-dialog-viewport-margin))');
        expect(rule).toContain('max-block-size: 100%');
      }
      for (const placement of ['top', 'bottom']) {
        const rule = ruleOf(placement);
        expect(rule).toContain('inline-size: 100%');
        expect(rule).toContain('max-inline-size: none');
        expect(rule).toContain('max-block-size: calc(100% - var(--cck-dialog-viewport-margin))');
      }
    });

    it('has no rule for center and outranks the non-modal rule by order and specificity', () => {
      expect(css).not.toContain('data-placement=center');
      const nonModal = css.indexOf('.cck-dialog__content[open]:not(:modal)');
      expect(nonModal).toBeGreaterThan(-1);
      for (const [placement] of DOCKED) expect(css.indexOf(at(placement))).toBeGreaterThan(nonModal);
    });

    it('slides each docked placement from its own edge with an animation, only without a reduced-motion preference', () => {
      const motion = reducedMotionBlocks(css).join('\n');
      for (const [placement] of DOCKED) {
        expect(motion).toContain(`.cck-dialog__content[data-state=open][data-placement=${placement}]`);
        expect(motion).toContain(`.cck-dialog__content[data-state=closed][data-placement=${placement}]`);
        expect(motion).toContain(`cck-dialog-${placement}-in`);
        expect(motion).toContain(`cck-dialog-${placement}-out`);
      }
      expect(css).not.toMatch(/transition:[^;]*translate/);
    });

    it('takes the CanvasText edge of a docked panel from the rule of the content, with no color of its own', () => {
      const docked = [...css.matchAll(/([^{}@]+)\{([^}]*)\}/g)].filter(([, selector]) =>
        selector.includes('data-placement'),
      );
      expect(docked.length).toBeGreaterThan(0);
      for (const [, selector, body] of docked) expect(body, selector).not.toContain('border-color');
      const forced = css.split('@media (forced-colors: active)')[1] ?? '';
      expect(declarationsOf(forced, '.cck-dialog__content')).toContain('border-color: CanvasText');
    });
  });

  describe('full and the phone width', () => {
    const FULL = '.cck-dialog__content[open][data-size=full]';
    const PHONE = '.cck-dialog__content[open]:not([data-placement=top], [data-placement=bottom])';
    const PHONE_CENTRED =
      '.cck-dialog__content[open]:not([data-placement=top], [data-placement=bottom], [data-placement=start], [data-placement=end], [data-size=full])';
    const MEDIA = '@media (max-width: 599.98px)';
    const phoneBlock = css.slice(css.indexOf(MEDIA));

    it('covers the viewport with no margin, border or radius, and sets no position, inset or transform', () => {
      const rule = declarationsOf(css, FULL) ?? '';
      for (const line of [
        'inline-size: 100%',
        'max-inline-size: 100%',
        'block-size: 100%',
        'max-block-size: 100%',
        'margin: 0',
        'border-width: 0',
        'border-radius: 0',
      ]) {
        expect(rule, line).toContain(line);
      }
      expect(rule).not.toMatch(/(^|[\s;])(position|inset|transform)\s*:/);
    });

    it('comes after the non-modal rule and the four docked rules', () => {
      const full = css.indexOf(FULL);
      expect(css.indexOf('.cck-dialog__content[open]:not(:modal)')).toBeGreaterThan(-1);
      for (const anchor of [
        '.cck-dialog__content[open]:not(:modal)',
        ...['start', 'end', 'top', 'bottom'].map((p) => `.cck-dialog__content[open][data-placement=${p}]`),
      ]) {
        expect(full, anchor).toBeGreaterThan(css.indexOf(anchor));
      }
    });

    it('has exactly one width media query, after the full rule, holding only the phone rules', () => {
      expect(css.match(/@media[^{]*(?:min|max)-width/g)).toHaveLength(1);
      expect(css.indexOf(MEDIA)).toBeGreaterThan(css.indexOf(FULL));
      const rule = declarationsOf(phoneBlock, PHONE) ?? '';
      for (const line of ['inline-size: 100%', 'max-inline-size: 100%', 'border-inline-width: 0']) {
        expect(rule, line).toContain(line);
      }
      expect(rule).not.toMatch(/(^|[\s;])(position|inset|transform|block-size|margin-block)\s*:/);
      const selectors = selectorsOf(phoneBlock.slice(0, phoneBlock.indexOf('}\n  }') + 1));
      expect(selectors).toEqual([PHONE, PHONE_CENTRED]);
    });

    it('leaves the inline margins on a phone to the placement, so a dialog with its own width keeps its place', () => {
      expect(declarationsOf(phoneBlock, PHONE)).not.toMatch(/(^|[\s;])margin/);
      expect(declarationsOf(phoneBlock, PHONE_CENTRED)).not.toMatch(/(^|[\s;])margin/);
    });

    it('draws the inline lines on a phone outside the box, so they show only beside a narrower dialog', () => {
      const rule = declarationsOf(phoneBlock, PHONE) ?? '';
      const width = 'var(--cck-dialog-border-width)';
      const color = 'var(--cck-dialog-border-color)';
      expect(rule).toContain(`${width} 0 ${color}`);
      expect(rule).toContain(`calc(-1 * ${width}) 0 ${color}`);
      expect(rule).toContain('var(--cck-dialog-shadow)');
    });

    it('takes the corners on a phone from the room beside a centred dialog', () => {
      const rule = declarationsOf(phoneBlock, PHONE_CENTRED) ?? '';
      expect(rule).toMatch(/border-radius: clamp\(0px, .*100vw - 100%.*var\(--cck-dialog-radius\)\) ?\/ ?var\(/);
      expect(rule).toContain('var(--cck-dialog-viewport-margin)');
    });

    it('draws the inline border of a centred dialog in forced colors, which drop the shadow', () => {
      const forced = css.split('@media (forced-colors: active)')[1] ?? '';
      expect(declarationsOf(forced, PHONE_CENTRED)).toContain('border-inline-width: var(--cck-dialog-border-width)');
    });

    /** The items of the selector lists `lists` that style the content of a message dialog. */
    const rivalsIn = (lists: string[]): string[] =>
      lists
        .flatMap(splitSelectorList)
        .filter(
          (selector) =>
            subjectOf(selector).includes('.cck-dialog__content') && selector.includes('.cck-message-dialog'),
        );

    it('outranks every message dialog rule of the content in the whole theme (0,3,0)', () => {
      const lists = selectorsOf(read('dist', 'styles.css'));
      const rivals = rivalsIn(lists);
      expect(rivals).toContain('.cck-dialog__content:has(> .cck-message-dialog)');
      expect(lists.flatMap(splitSelectorList)).toContain(PHONE);
      expect(specificity(PHONE)).toEqual([0, 3, 0]);
      for (const rival of rivals) {
        const [ids, classes] = specificity(rival);
        expect(ids === 0 && classes < 3, rival).toBe(true);
      }
    });

    it('finds a rival and counts its specificity whatever the depth of its functions', () => {
      const nested = '.cck-dialog__content:has(> .cck-message-dialog:not(.x))';
      expect(rivalsIn([`.cck-dialog__body, ${nested}`])).toEqual([nested]);
      const attribute = '.cck-dialog__content[data-x~=y]:has(> .cck-message-dialog)';
      expect(rivalsIn([attribute])).toEqual([attribute]);
      expect(specificity('.x:not(:is(.a .b, :where(.c)) .d)')).toEqual([0, 4, 0]);
    });
  });

  describe('dividers', () => {
    const HEADER = '.cck-dialog__header[data-header-divider]';
    const FOOTER = '.cck-dialog__footer[data-footer-divider]';
    const line = (side: string): string =>
      `${side}: var(--cck-dialog-divider-width) solid var(--cck-dialog-divider-color)`;

    it('draws the header line at its block end, from border to border, with the content gap on both sides', () => {
      const rule = declarationsOf(css, HEADER) ?? '';
      expect(rule).toContain(line('border-block-end'));
      expect(rule).toContain('margin-inline: calc(-1 * var(--cck-dialog-padding))');
      expect(rule).toContain('padding-inline: var(--cck-dialog-padding)');
      expect(rule).toContain('padding-block-end: var(--cck-dialog-gap)');
    });

    it('draws the footer line at its block start, with the content gap on both sides', () => {
      const rule = declarationsOf(css, FOOTER) ?? '';
      expect(rule).toContain(line('border-block-start'));
      expect(rule).toContain('margin-inline: calc(-1 * var(--cck-dialog-padding))');
      expect(rule).toContain('padding-inline: var(--cck-dialog-padding)');
      expect(rule).toContain('padding-block-start: var(--cck-dialog-gap)');
    });

    it('uses the part own attribute, never a selector from the content down', () => {
      const selectors = selectorsOf(css).filter((s) => /data-(header|footer)-divider/.test(s));
      expect(selectors.length).toBeGreaterThan(0);
      for (const selector of selectors) expect(selector).not.toMatch(/\.cck-dialog__content[\s>+~]/);
    });

    it('is CanvasText in forced colors', () => {
      const forced = css.split('@media (forced-colors: active)')[1] ?? '';
      expect(forced).toContain('data-header-divider');
      expect(forced).toContain('data-footer-divider');
    });

    it('keeps the footer space of a wrapper of the author as a margin, so the line has the gap above it too', () => {
      const rule = declarationsOf(css, '.cck-dialog__footer:not(.cck-dialog__content > *)') ?? '';
      expect(rule).toContain('margin-block-start: var(--cck-dialog-gap)');
    });
  });
});
