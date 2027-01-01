import { describe, expect, it } from 'vitest';
import {
  declarationsOf,
  read,
  ref,
  selectorsOf,
  sizePx,
  sizeTokenOf,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

const toggle = read('dist', 'components', 'toggle.css');
const group = read('dist', 'components', 'toggle-group.css');
const whole = read('dist', 'styles.css');
const SIZES = ['sm', 'md', 'lg'] as const;
const ITEM = '.cck-toggle-group > .cck-toggle';

describe('toggle output', () => {
  it('puts the rules inside @layer cocokits, in its entries and in the whole theme', () => {
    expect(toggle.startsWith('@layer cocokits {')).toBe(true);
    expect(group.startsWith('@layer cocokits {')).toBe(true);
    expect(whole).toContain('.cck-toggle[data-variant=outline] {');
    expect(whole).toContain(`${ITEM} {`);
  });

  it('loads the Toggle rules before the group rules in the whole theme, so the group wins by order', () => {
    expect(whole.indexOf('.cck-toggle[data-variant=outline] {')).toBeLessThan(whole.indexOf(`${ITEM} {`));
  });

  it('starts every selector with a CocoKits class, joins parts with child combinators and uses no bare attribute', () => {
    for (const sheet of [toggle, group]) {
      for (const selector of selectorsOf(sheet)) {
        const flat = selector.replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '()');
        for (const part of flat.split(',')) {
          const tokens = part.trim().split(/\s+/);
          expect(tokens[0], selector).toMatch(/^\.cck-/);
          tokens.forEach((token, index) => {
            if (index % 2 === 1) expect(token, selector).toMatch(/^[>~+]$/);
          });
        }
      }
    }
  });

  it('selects state with the base attributes, never with ARIA', () => {
    expect(toggle + group).not.toMatch(/\[aria-|\[role/);
  });

  it('restates [hidden] on both roots', () => {
    expect(toggle).toContain('.cck-toggle[hidden]');
    expect(group).toContain('.cck-toggle-group[hidden]');
  });

  it('eases only inside prefers-reduced-motion: no-preference', () => {
    expect(toggle).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(toggle.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n {2}\}\n/g, '')).not.toContain(
      'transition',
    );
  });
});

describe('toggle tokens', () => {
  it.each(SIZES)('emits the size tokens for the Toggle and the group, mode %s', (mode) => {
    expect(tokensCss).toContain(
      `.cck-toggle[data-size=${mode}], .cck-toggle-group[data-size=${mode}] {`
        .replace('.cck-toggle[data-size=md]', '.cck-toggle, .cck-toggle[data-size=md]')
        .replace('.cck-toggle-group[data-size=md]', '.cck-toggle-group, .cck-toggle-group[data-size=md]'),
    );
  });

  it('puts none of them on :root', () => {
    const onRoot = tokensCss
      .split('  }')
      .filter((block) => block.includes(':root'))
      .join('');
    expect(onRoot).not.toContain('--cck-toggle-');
  });

  it.each([
    ['sm', 'control-sm'],
    ['md', 'control-md'],
    ['lg', 'control-lg'],
  ])('sets the height of size %s to %s, as the Button', (mode, alias) => {
    expect(sizeTokenOf('.cck-toggle', mode, 'toggle-height')).toBe(ref(alias));
    expect(sizeTokenOf('.cck-toggle-group', mode, 'toggle-height')).toBe(ref(alias));
  });

  it.each([
    ['toggle-radius', 'radius-md'],
    ['toggle-border-color', 'border-2'],
    ['toggle-outline-bg', 'surface-1'],
    ['toggle-shadow', 'shadow-xs'],
  ])('points %s at %s', (name, alias) => {
    expect(structureTokenOf('.cck-toggle', name)).toContain(alias);
  });

  it.each([
    ['toggle-group-padding', 'spacing-3'],
    ['toggle-group-gap', 'spacing-2'],
    ['toggle-group-radius', 'radius-md'],
    ['toggle-group-vertical-radius', 'radius-lg'],
    ['toggle-group-border-width', 'border-width-1'],
    ['toggle-group-border-color', 'border-2'],
    ['toggle-group-invalid-border-color', 'danger-color'],
    ['toggle-group-item-radius', 'radius-sm'],
    ['toggle-group-item-label-color', 'text-3'],
    ['toggle-group-item-active-label-color', 'text-1'],
  ])('points %s at %s, as the bordered Tabs list', (name, alias) => {
    expect(structureTokenOf('.cck-toggle-group', name)).toContain(alias);
  });
});

describe('toggle look', () => {
  it('is the Button recipe: outline has a border and a fill, basic neither', () => {
    expect(declarationsOf(toggle, '.cck-toggle[data-variant=outline]')).toContain(
      '--_fill: var(--cck-toggle-outline-bg)',
    );
    expect(declarationsOf(toggle, '.cck-toggle[data-variant=outline]')).toContain(
      'border-color: var(--cck-toggle-border-color)',
    );
    expect(toggle).not.toContain('[data-variant=basic]');
  });

  it('gives a pressed Toggle the solid pair of its color family and no visible border', () => {
    const rule = declarationsOf(toggle, '.cck-toggle[data-pressed]') ?? '';
    expect(rule).toContain('--_fill: var(--cck-toggle-pressed-bg)');
    expect(rule).toContain('--_ink: var(--cck-toggle-pressed-label-color)');
    expect(rule).toContain('border-color: transparent');
    expect(structureTokenOf('.cck-toggle', 'toggle-pressed-bg')).toBe('var(--cck-color)');
    expect(structureTokenOf('.cck-toggle', 'toggle-pressed-label-color')).toBe('var(--cck-on-color)');
    // After the outline rule at the same specificity, so it wins the border.
    expect(toggle.indexOf('.cck-toggle[data-pressed] {')).toBeGreaterThan(
      toggle.indexOf('.cck-toggle[data-variant=outline] {'),
    );
  });

  it('makes a Toggle with an icon alone a square of its height', () => {
    const rule = declarationsOf(toggle, '.cck-toggle:has(> .cck-svg-icon:only-child)') ?? '';
    expect(rule).toContain('inline-size: var(--cck-toggle-height)');
    expect(rule).toContain('padding-inline: 0');
  });

  it('draws the hover and active fill from the state layer, never on a disabled Toggle', () => {
    expect(toggle).toMatch(
      /\.cck-toggle:hover:not\(\[data-disabled\], :disabled\) \{\s*background-color: color-mix\(in srgb, var\(--_fill\), var\(--_ink\) var\(--cck-toggle-hover-mix\)\)/,
    );
    expect(toggle).toContain('var(--cck-toggle-active-mix)');
  });

  it('fades a disabled Toggle and removes its shadow', () => {
    const rule = declarationsOf(toggle, '.cck-toggle[data-disabled], .cck-toggle:disabled') ?? '';
    expect(rule).toContain('opacity: var(--cck-toggle-disabled-opacity)');
    expect(rule).toContain('box-shadow: none');
    expect(rule).toContain('cursor: not-allowed');
  });

  it('draws the focus ring outside a standalone Toggle', () => {
    const rule = declarationsOf(toggle, '.cck-toggle:focus-visible') ?? '';
    expect(rule).toContain('outline-offset: var(--cck-toggle-focus-offset)');
  });

  it('has forced-colors rules: border, pressed highlight with its own colors, disabled and focus', () => {
    const forced = toggle.slice(toggle.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('border-color: ButtonText');
    expect(forced).toContain('forced-color-adjust: none');
    expect(forced).toContain('background-color: Highlight');
    expect(forced).toContain('color: HighlightText');
    expect(forced).toContain('color: GrayText');
    expect(forced).toContain('outline-color: Highlight');
  });
});

describe('toggle group box', () => {
  it('is a row box as high as a Toggle of its size, with the padding, border and shadow of the Tabs border list', () => {
    const rule = declarationsOf(group, '.cck-toggle-group') ?? '';
    expect(rule).toContain('display: inline-flex');
    expect(rule).toContain('min-block-size: var(--cck-toggle-height)');
    expect(rule).toContain('padding: var(--cck-toggle-group-padding)');
    expect(rule).toContain('border: var(--cck-toggle-group-border-width) solid var(--cck-toggle-group-border-color)');
    expect(rule).toContain('box-shadow: var(--cck-toggle-group-shadow)');
    expect(rule).toContain('gap: var(--cck-toggle-group-gap)');
  });

  it('draws an invalid group in the danger color: its box, or each Toggle of a joined group, but not a disabled one', () => {
    const invalid = ':where([data-invalid]:not([data-disabled]))';
    for (const selector of [
      `.cck-toggle-group${invalid}`,
      `.cck-toggle-group[data-variant=joined]${invalid} > .cck-toggle:where(:not([data-pressed]))`,
    ])
      expect(declarationsOf(group, selector), selector).toContain(
        'border-color: var(--cck-toggle-group-invalid-border-color)',
      );
  });

  it('is a column with the larger radius while vertical', () => {
    const rule = declarationsOf(group, '.cck-toggle-group[data-orientation=vertical]') ?? '';
    expect(rule).toContain('flex-direction: column');
    expect(rule).toContain('--_box-radius: var(--cck-toggle-group-vertical-radius)');
  });

  it('takes the box height off its Toggles so the two meet: inner height = height - 2 * (padding + border)', () => {
    expect(declarationsOf(group, '.cck-toggle-group') ?? '').toContain(
      '--_inset: calc(var(--cck-toggle-group-padding) + var(--cck-toggle-group-border-width))',
    );
    expect(declarationsOf(group, ITEM) ?? '').toContain(
      '--_item-size: max(var(--cck-toggle-group-item-min-size), calc(var(--cck-toggle-height) - 2 * var(--_inset)))',
    );
    expect(declarationsOf(group, ITEM) ?? '').toContain('min-block-size: var(--_item-size)');
  });

  it('gives a Toggle in it no border and no shadow, whatever its variant, and a corner concentric with the box', () => {
    const rule = declarationsOf(group, ITEM) ?? '';
    expect(rule).toContain('border: 0');
    expect(rule).toContain('box-shadow: none');
    expect(rule).toContain(
      'border-radius: max(var(--cck-toggle-group-item-radius), var(--_box-radius) - var(--_inset))',
    );
  });

  it('draws label text/3 at rest and text/1 on hover while unpressed, and the pressed pair when pressed', () => {
    expect(declarationsOf(group, ITEM)).toContain('--_ink: var(--cck-toggle-group-item-label-color)');
    expect(declarationsOf(group, `${ITEM}[data-pressed]`)).toContain('--_fill: var(--cck-toggle-pressed-bg)');
    expect(declarationsOf(group, `${ITEM}[data-pressed]`)).toContain(`--_ink: ${ref('toggle-pressed-label-color')}`);
    expect(declarationsOf(group, `${ITEM}:hover:not([data-disabled], :disabled, [data-pressed])`)).toContain(
      '--_ink: var(--cck-toggle-group-item-active-label-color)',
    );
  });

  it('lets no hover rule change the ink of a pressed Toggle', () => {
    const hovers = selectorsOf(toggle + group).filter((selector) => selector.includes(':hover'));
    for (const selector of hovers) {
      if (!declarationsOf(toggle + group, selector)?.includes('--_ink:')) continue;
      expect(selector).toContain(':disabled, [data-pressed])');
    }
  });

  it('draws the ring of a pressed Toggle in its ink, two focus widths inside', () => {
    const rule = declarationsOf(group, `${ITEM}[data-pressed]:focus-visible`) ?? '';
    expect(rule).toContain('outline-color: var(--_ink)');
    expect(rule).toContain(`outline-offset: calc(-2 * ${ref('toggle-focus-width')})`);
  });

  it('draws the focus ring inside the Toggle', () => {
    expect(declarationsOf(group, `${ITEM}:focus-visible`)).toContain(
      'outline-offset: calc(-1 * var(--cck-toggle-focus-width))',
    );
  });

  it('makes an icon-only Toggle in it a square of the inner height', () => {
    expect(declarationsOf(group, `${ITEM}:has(> .cck-svg-icon:only-child)`)).toContain(
      'inline-size: var(--_item-size)',
    );
  });

  it('never lets a Toggle in it fall under the 24px target size, in any size or density', () => {
    expect(sizePx(structureTokenOf('.cck-toggle-group', 'toggle-group-item-min-size'))).toBe(24);
  });

  it('shares the width of a stretched row group among its Toggles, and leaves a column and a content-sized group as is', () => {
    expect(declarationsOf(group, ITEM)).toContain('flex-grow: 1');
    expect(declarationsOf(group, '.cck-toggle-group[data-orientation=vertical] > .cck-toggle')).toContain(
      'flex-grow: 0',
    );
    expect(declarationsOf(group, ITEM)).not.toMatch(/flex-basis|flex: /);
  });

  it('has forced-colors rules: border and the highlight of a pressed Toggle', () => {
    const forced = group.slice(group.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('border-color: ButtonText');
    expect(forced).toContain('background-color: Highlight');
    expect(forced).toContain('color: HighlightText');
  });

  it('draws the ring of a focused pressed Toggle in HighlightText in forced colors, over the ink ring', () => {
    const forced = group.slice(group.indexOf('@media (forced-colors: active)'));
    const selector = `${ITEM}[data-pressed]:not([data-disabled], :disabled):focus-visible`;
    expect(declarationsOf(forced, selector)).toContain('outline-color: HighlightText');
    expect(group.indexOf(selector)).toBeGreaterThan(group.indexOf(`${ITEM}[data-pressed]:focus-visible {`));
    // The lone Toggle and an unpressed Toggle of a group keep the highlight.
    expect(toggle.slice(toggle.indexOf('@media (forced-colors: active)'))).toContain('outline-color: Highlight;');
    expect(forced).not.toContain('outline-offset');
  });
});

describe('toggle group joined', () => {
  const J = '.cck-toggle-group[data-variant=joined]';
  const row = `${J}:not([data-orientation=vertical])`;
  const column = `${J}[data-orientation=vertical]`;
  const first = '.cck-toggle:not(.cck-toggle ~ .cck-toggle)';
  const last = '.cck-toggle:not(:has(~ .cck-toggle))';

  it('is a bar with no box: no padding, gap or border, the outline shadow, no inset, the Toggle radius', () => {
    const rule = declarationsOf(group, J) ?? '';
    expect(rule).toContain('--_inset: 0px');
    expect(rule).toContain(`--_box-radius: ${ref('toggle-radius')}`);
    expect(rule).toContain('gap: 0');
    expect(rule).toContain('padding: 0');
    expect(rule).toContain('border: 0');
    expect(rule).toContain(`box-shadow: ${ref('toggle-shadow')}`);
    expect(declarationsOf(group, `${J}[data-disabled]`)).toContain('box-shadow: none');
  });

  it('comes after the vertical rule, so it wins in a column too', () => {
    expect(group.indexOf(`${J} {`)).toBeGreaterThan(group.indexOf('.cck-toggle-group[data-orientation=vertical] {'));
  });

  it('gives each Toggle the outline look: border, fill, ink, square corners and no shadow', () => {
    const rule = declarationsOf(group, `${J} > .cck-toggle`) ?? '';
    expect(rule).toContain(`--_fill: ${ref('toggle-outline-bg')}`);
    expect(rule).toContain(`--_ink: ${ref('toggle-label-color')}`);
    expect(rule).toContain(`border: ${ref('toggle-border-width')} solid ${ref('toggle-border-color')}`);
    expect(rule).toContain('border-radius: 0');
    expect(rule).toContain('box-shadow: none');
  });

  it('gives a pressed Toggle the pressed pair over the lines it shares, and keeps the resting ink on hover', () => {
    const pressed = declarationsOf(group, `${J} > .cck-toggle[data-pressed]`) ?? '';
    expect(pressed).toContain(`--_fill: ${ref('toggle-pressed-bg')}`);
    expect(pressed).toContain(`--_ink: ${ref('toggle-pressed-label-color')}`);
    expect(pressed).toContain('border-color: transparent');
    expect(pressed).toContain('z-index: 1');
    expect(declarationsOf(group, `${J} > .cck-toggle:hover:not([data-disabled], :disabled, [data-pressed])`)).toContain(
      `--_ink: ${ref('toggle-label-color')}`,
    );
  });

  it('makes the neighbors share one border line, along the axis of the group', () => {
    expect(declarationsOf(group, `${row} > .cck-toggle ~ .cck-toggle`)).toContain(
      `margin-inline-start: calc(-1 * ${ref('toggle-border-width')})`,
    );
    expect(declarationsOf(group, `${column} > .cck-toggle ~ .cck-toggle`)).toContain(
      `margin-block-start: calc(-1 * ${ref('toggle-border-width')})`,
    );
  });

  it('shares the whole width of a stretched row bar equally among its Toggles (086-C1), and not that of a column', () => {
    expect(declarationsOf(group, `${row} > .cck-toggle`)).toContain('flex: 1 1 0');
    expect(declarationsOf(group, `${column} > .cck-toggle`) ?? '').not.toContain('flex: 1 1 0');
  });

  it('keeps those layers inside the group: its root is a stacking context', () => {
    expect(declarationsOf(group, J)).toContain('isolation: isolate');
  });

  it('raises the focused Toggle over its neighbors, a pressed one included', () => {
    expect(declarationsOf(group, `${J} > .cck-toggle:focus-visible`)).toContain('z-index: 2');
    expect(group.indexOf(`${J} > .cck-toggle:focus-visible`)).toBeGreaterThan(
      group.indexOf(`${J} > .cck-toggle[data-pressed]`),
    );
  });

  it('rounds only the outer corners, with logical longhands, by Toggle not by child position', () => {
    const radius = ref('toggle-radius');
    const rowFirst = declarationsOf(group, `${row} > ${first}`) ?? '';
    expect(rowFirst).toContain(`border-start-start-radius: ${radius}`);
    expect(rowFirst).toContain(`border-end-start-radius: ${radius}`);
    const rowLast = declarationsOf(group, `${row} > ${last}`) ?? '';
    expect(rowLast).toContain(`border-start-end-radius: ${radius}`);
    expect(rowLast).toContain(`border-end-end-radius: ${radius}`);
    const columnFirst = declarationsOf(group, `${column} > ${first}`) ?? '';
    expect(columnFirst).toContain(`border-start-start-radius: ${radius}`);
    expect(columnFirst).toContain(`border-start-end-radius: ${radius}`);
    const columnLast = declarationsOf(group, `${column} > ${last}`) ?? '';
    expect(columnLast).toContain(`border-end-start-radius: ${radius}`);
    expect(columnLast).toContain(`border-end-end-radius: ${radius}`);
    expect(group).not.toContain(':last-child');
  });

  it('has its own forced-colors border, GrayText when disabled', () => {
    const forced = group.slice(group.indexOf('@media (forced-colors: active)'));
    expect(declarationsOf(forced, `${J} > .cck-toggle`)).toContain('border-color: ButtonText');
    expect(declarationsOf(forced, `${J} > .cck-toggle:is([data-disabled], :disabled)`)).toContain(
      'border-color: GrayText',
    );
  });
});
