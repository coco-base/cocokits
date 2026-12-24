import { describe, expect, it } from 'vitest';
import {
  declarationsOf,
  declarationsOfAll,
  read,
  ref,
  selectorsOf,
  sizeTokenOf,
  specificity,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

const css = read('dist', 'components', 'tabs.css');
const source = read('src', 'styles', 'components', '_tabs.scss');
const forced = css.slice(css.indexOf('@media (forced-colors: active)'));

/** The rules of the sheet outside every `prefers-reduced-motion: no-preference` block. */
const withoutMotion = (sheet: string): string =>
  sheet.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n {2}\}\n/g, '');

/** The px value of a theme token in a density mode, following its alias chain. */
function px(name: string, density: string): number {
  const value =
    structureTokenOf(`[data-cck-spacing=${density}]`, name) ?? structureTokenOf(':root', name) ?? `missing ${name}`;
  const alias = /^var\(--cck-([\w-]+)\)$/.exec(value)?.[1];
  return alias ? px(alias, density) : Number.parseFloat(value);
}

describe('tabs output', () => {
  it('puts the rules inside @layer cocokits, in its entry and in the whole theme', () => {
    expect(css.startsWith('@layer cocokits {')).toBe(true);
    expect(read('dist', 'styles.css')).toContain('.cck-tabs {');
  });

  it('emits its size tokens on the root class and never on :root', () => {
    expect(tokensCss).toContain('.cck-tabs[data-size=sm], .cck-tab-nav[data-size=sm] {');
    expect(tokensCss).toContain('.cck-tabs, .cck-tabs[data-size=md], .cck-tab-nav, .cck-tab-nav[data-size=md] {');
    const onRoot = tokensCss
      .split('  }')
      .filter((block) => block.includes(':root'))
      .join('');
    expect(onRoot).not.toContain('--cck-tabs-');
  });

  it('reads its own tokens, the geometry of the base and private properties it sets itself', () => {
    const names = [...new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]))];
    expect(names.length).toBeGreaterThan(10);
    for (const name of names) {
      if (name.startsWith('--active-tab-')) continue;
      if (name.startsWith('--_')) {
        expect(css, name).toContain(`${name}:`);
        continue;
      }
      expect(name.startsWith('--cck-tabs-'), name).toBe(true);
      expect(tokensCss, name).toContain(`${name}:`);
    }
  });

  it('reads the four variables the base writes on the indicator, each with an empty fallback', () => {
    for (const name of ['left', 'top', 'width', 'height']) {
      expect(css).toContain(`var(--active-tab-${name}, 0)`);
    }
  });

  it('starts every selector with a CocoKits class and joins parts with child combinators only', () => {
    const selectors = selectorsOf(css);
    expect(selectors.length).toBeGreaterThan(10);
    for (const selector of selectors) {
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

  it('selects state with the base attributes, never with ARIA or an unbuilt class', () => {
    expect(css).not.toMatch(/\[aria-|\[role/);
    expect(css).not.toMatch(/\.cck-tabs--|\.is-/);
  });

  it('slides the indicator and fades the label only inside @media (prefers-reduced-motion: no-preference)', () => {
    expect(css).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(withoutMotion(css)).not.toContain('transition');
    expect(css).toMatch(
      /\.cck-tabs > \.cck-tabs__list:where\(:hover, :focus-within\) > \.cck-tabs__indicator \{\s*transition: translate var\(--cck-tabs-motion-duration\) ease, inline-size/,
    );
    expect(declarationsOf(css, '.cck-tabs > .cck-tabs__list > .cck-tabs__trigger')).not.toContain('transition');
    expect(css).toContain('transition-property: color;');
  });

  it('uses :hover to color the label of an enabled tab and to switch the slide on, with no pressed look', () => {
    const hovers = source.split('\n').filter((line) => line.includes(':hover'));
    expect(hovers).toHaveLength(2);
    expect(source).toContain('#{$look}:hover:not([data-disabled], :disabled) {');
    expect(source).toContain(':where(:hover, :focus-within) > .cck-#{$block}__indicator {\n      transition:');
    expect(source).not.toMatch(/:active/);
    expect(
      declarationsOf(
        css,
        '.cck-tabs > .cck-tabs__list > .cck-tabs__trigger:not(.cck-button, .cck-icon-button):hover:not([data-disabled], :disabled)',
      ),
    ).toMatch(/^\s*color: var\(--cck-tabs-hover-label-color\);\s*$/);
  });

  it('keeps a marker for the selected tab in forced colors', () => {
    expect(forced).toContain('Highlight;');
    expect(forced).toContain('HighlightText');
    expect(forced).toContain('GrayText');
  });

  it('sizes the triggers from the control height, less the inset of a boxed list', () => {
    expect(declarationsOf(css, '.cck-tabs > .cck-tabs__list > .cck-tabs__trigger')).toContain(
      'min-block-size: calc(var(--cck-tabs-height) - 2 * var(--_inset, 0px))',
    );
    expect(declarationsOf(css, '.cck-tabs[data-variant=border] > .cck-tabs__list')).toContain(
      '--_inset: calc(var(--cck-tabs-list-padding) + var(--cck-tabs-list-border-width))',
    );
    expect(declarationsOf(css, '.cck-tabs[data-variant=fill] > .cck-tabs__list')).toContain(
      '--_inset: var(--cck-tabs-list-padding)',
    );
    for (const mode of ['sm', 'md', 'lg']) {
      expect(sizeTokenOf('.cck-tabs', mode, 'tabs-height')).toBe(ref(`control-${mode}`));
    }
  });

  // The trigger is the target: control height less twice the inset of the list (padding, plus the border in border).
  // The `sm` triggers in SHORT are under 24px. A horizontal tab still passes WCAG 2.5.8 on the spacing exception,
  // because it is at least 24px wide; a vertical Compact `border` list does not.
  const SHORT = new Set(['border sm normal', 'border sm compact', 'border sm comfortable', 'fill sm compact']);
  it.each(['normal', 'compact', 'comfortable'])(
    'keeps every trigger at least 24px high in the %s density',
    (density) => {
      const padding = px('spacing-3', density);
      const border = px('border-width-1', density);
      const insets = { border: padding + border, fill: padding, line: 0, basic: 0 };
      const short: string[] = [];
      for (const mode of ['sm', 'md', 'lg']) {
        for (const [variant, inset] of Object.entries(insets)) {
          const height = px(`control-${mode}`, density) - 2 * inset;
          if (height < 24 && !SHORT.has(`${variant} ${mode} ${density}`))
            short.push(`${variant} ${mode}: ${String(height)}px`);
        }
      }
      expect(short).toEqual([]);
    },
  );

  it.each([
    ['root', '.cck-tabs'],
    ['list', '.cck-tabs > .cck-tabs__list'],
    ['trigger', '.cck-tabs > .cck-tabs__list > .cck-tabs__trigger'],
    ['trigger label', '.cck-tabs > .cck-tabs__list > .cck-tabs__trigger > .cck-tabs__trigger-label'],
    ['panel', '.cck-tabs__panel'],
  ])('restates [hidden] on the %s, because it sets display', (_part, selector) => {
    expect(declarationsOf(css, selector)).toMatch(/display:\s*(inline-)?(flex|block)/);
    expect(declarationsOf(css, `${selector}[hidden]`)).toContain('display: none');
  });
});

describe('tabs design match', () => {
  const ROOT = '.cck-tabs';
  const size = (mode: string, name: string): string | undefined => sizeTokenOf(ROOT, mode, `tabs-${name}`);
  const own = (name: string): string | undefined => structureTokenOf(ROOT, `tabs-${name}`);
  const triggers = '.cck-tabs > .cck-tabs__list > .cck-tabs__trigger';
  const navCss = read('dist', 'components', 'tab-nav.css');

  it.each([
    ['sm', 'control-sm', 'spacing-4'],
    ['md', 'control-md', 'spacing-5'],
    ['lg', 'control-lg', 'spacing-6'],
  ])('size %s: height %s, trigger padding %s, label text-sm from one text group', (mode, height, padding) => {
    expect(size(mode, 'height')).toBe(ref(height));
    expect(size(mode, 'trigger-height')).toBeUndefined();
    expect(size(mode, 'trigger-padding-inline')).toBe(ref(padding));
    for (const part of ['font-family', 'font-size', 'line-height', 'letter-spacing'])
      expect(size(mode, `label-${part}`), part).toBe(ref(`text-sm-${part}`));
  });

  it.each([
    ['gap', 'spacing-6'],
    ['list-gap', 'spacing-2'],
    ['list-padding', 'spacing-3'],
    ['list-radius', 'radius-md'],
    ['vertical-list-radius', 'radius-lg'],
    ['list-border-width', 'border-width-1'],
    ['list-border-color', 'border-2'],
    ['border-list-shadow', 'shadow-xs'],
    ['list-bg', 'surface-2'],
    ['line-width', 'border-width-1'],
    ['line-color', 'border-1'],
    ['trigger-radius', 'radius-sm'],
    ['basic-trigger-radius', 'radius-md'],
    ['trigger-gap', 'spacing-4'],
    ['label-font-weight', 'font-weight-medium'],
    ['label-color', 'text-3'],
    ['fill-label-color', 'text-2'],
    ['hover-label-color', 'text-1'],
    ['selected-label-color', 'text-1'],
    ['indicator-bg', 'container'],
    ['fill-indicator-bg', 'surface-1'],
    ['fill-indicator-shadow', 'shadow-sm'],
    ['indicator-line-width', 'border-width-2'],
    ['indicator-line-color', 'color'],
    ['indicator-line-neutral-color', 'text-1'],
    ['disabled-opacity', 'opacity-50'],
    ['focus-color', 'focus-2'],
    ['focus-width', 'border-width-2'],
    ['focus-offset', 'spacing-2'],
    ['button-mark-focus-width', 'size-4'],
    ['button-mark-inset', 'size-8'],
  ])('structure token %s is %s', (name, value) => {
    expect(own(name)).toBe(ref(value));
  });

  it.each(['panel-padding', 'list-border-radius', 'disabled-bg', 'disabled-label-color'])(
    'has no token %s any more',
    (name) => {
      expect(own(name)).toBeUndefined();
    },
  );

  it('rounds both boxed lists with the list radius, and a vertical boxed list with its own radius', () => {
    for (const variant of ['border', 'fill']) {
      expect(declarationsOf(css, `${ROOT}[data-variant=${variant}] > .cck-tabs__list`)).toContain(
        'border-radius: var(--_list-radius, var(--cck-tabs-list-radius))',
      );
    }
    expect(
      declarationsOf(
        css,
        `${ROOT}:is([data-variant=border], [data-variant=fill])[data-orientation=vertical] > .cck-tabs__list`,
      ),
    ).toContain('--_list-radius: var(--cck-tabs-vertical-list-radius)');
  });

  it('keeps the trigger and the indicator of a boxed list concentric with it, and basic on its own radius', () => {
    expect(
      declarationsOf(
        css,
        `${ROOT}:is([data-variant=border], [data-variant=fill]) > .cck-tabs__list > :is(.cck-tabs__trigger:not(.cck-button, .cck-icon-button), .cck-tabs__indicator)`,
      ),
    ).toContain(
      'border-radius: max(var(--cck-tabs-trigger-radius), var(--_list-radius, var(--cck-tabs-list-radius)) - var(--_inset))',
    );
    expect(
      declarationsOf(
        css,
        `${ROOT}[data-variant=basic] > .cck-tabs__list > :is(.cck-tabs__trigger:not(.cck-button, .cck-icon-button), .cck-tabs__indicator)`,
      ),
    ).toContain('border-radius: var(--cck-tabs-basic-trigger-radius)');
  });

  it('draws the border list with a border and a shadow, the fill indicator as a card, the line as an inset shadow', () => {
    const border = declarationsOf(css, `${ROOT}[data-variant=border] > .cck-tabs__list`) ?? '';
    expect(border).toContain('border: var(--cck-tabs-list-border-width) solid var(--cck-tabs-list-border-color)');
    expect(border).toContain('box-shadow: var(--cck-tabs-border-list-shadow)');
    const card = declarationsOf(css, `${ROOT}[data-variant=fill] > .cck-tabs__list > .cck-tabs__indicator`) ?? '';
    expect(card).toContain('background-color: var(--cck-tabs-fill-indicator-bg)');
    expect(card).toContain('box-shadow: var(--cck-tabs-fill-indicator-shadow)');
    expect(declarationsOf(css, `${ROOT}[data-variant=line] > .cck-tabs__list`)).toContain(
      'box-shadow: inset 0 calc(-1 * var(--cck-tabs-line-width)) 0 var(--cck-tabs-line-color)',
    );
    const vertical = `${ROOT}[data-variant=line][data-orientation=vertical] > .cck-tabs__list`;
    expect(declarationsOf(css, vertical)).toContain(
      'box-shadow: inset calc(-1 * var(--cck-tabs-line-width)) 0 0 var(--cck-tabs-line-color)',
    );
    expect(declarationsOf(css, `${vertical}:dir(rtl)`)).toContain(
      'box-shadow: inset var(--cck-tabs-line-width) 0 0 var(--cck-tabs-line-color)',
    );
  });

  it('colors the label at rest and the selected label from their tokens', () => {
    expect(declarationsOf(css, `${triggers}:not(.cck-button, .cck-icon-button)`)).toContain(
      'color: var(--cck-tabs-label-color)',
    );
    expect(declarationsOf(css, `${triggers}:not(.cck-button, .cck-icon-button)[data-selected]`)).toContain(
      'color: var(--cck-tabs-selected-label-color)',
    );
  });

  it.each([
    ['tabs', 'trigger', 'data-selected', css],
    ['tab-nav', 'link', 'data-active', navCss],
  ])('colors the %s %s of a fill list before the hover and %s rules, so both win', (block, part, selected, sheet) => {
    const trigger = `.cck-${block} > .cck-${block}__list > .cck-${block}__${part}:not(.cck-button, .cck-icon-button)`;
    const fill = `.cck-${block}[data-variant=fill] > .cck-${block}__list > .cck-${block}__${part}:not(.cck-button, .cck-icon-button)`;
    expect(declarationsOf(sheet, fill)).toContain('color: var(--cck-tabs-fill-label-color)');
    expect(sheet.indexOf(`${fill} {`)).toBeLessThan(
      sheet.indexOf(`${trigger}:hover:not([data-disabled], :disabled) {`),
    );
    expect(sheet.indexOf(`${fill} {`)).toBeLessThan(sheet.indexOf(`${trigger}[${selected}] {`));
  });

  it.each([
    ['tabs', 'trigger', 'data-selected', css],
    ['tab-nav', 'link', 'data-active', navCss],
  ])('gives the %s %s a hover label, the pointer cursor and a faded disabled state', (block, part, selected, sheet) => {
    const trigger = `.cck-${block} > .cck-${block}__list > .cck-${block}__${part}`;
    expect(sheet).not.toContain('hover-bg');
    expect(
      declarationsOf(sheet, `${trigger}:not(.cck-button, .cck-icon-button):hover:not([data-disabled], :disabled)`),
    ).toContain('color: var(--cck-tabs-hover-label-color)');
    expect(declarationsOf(sheet, `${trigger}:not(.cck-button, .cck-icon-button)`)).toContain('cursor: pointer');
    const plain = `${trigger}:not(.cck-button, .cck-icon-button)`;
    const disabled = declarationsOf(sheet, `${plain}[data-disabled],\n  ${plain}:disabled`) ?? '';
    expect(disabled).toContain('opacity: var(--cck-tabs-disabled-opacity)');
    expect(disabled).toContain('cursor: not-allowed');
    expect(disabled).not.toContain('background-color');
    expect(selected).toMatch(/^data-/);
  });

  it('gives the Tabs and the TabNav panel one rule without padding, and hover no forced-colors rule', () => {
    expect(forced).not.toContain(':hover');
    for (const [block, sheet] of [
      ['tabs', css],
      ['tab-nav', navCss],
    ] as const) {
      expect(declarationsOf(sheet, `.cck-${block}__panel`)).toMatch(
        /^\s*box-sizing: border-box;\s*display: block;\s*$/,
      );
      expect(declarationsOf(sheet, `.cck-${block} > .cck-${block}__panel`)).toBeUndefined();
    }
    expect(css).not.toContain('panel-padding');
    expect(source).toContain('@mixin panel-rules($block)');
  });

  it('draws the neutral line indicator in its own color, keeps the list on one row and scrolls it', () => {
    expect(
      declarationsOf(
        css,
        `${ROOT}[data-variant=line][data-cck-color=neutral] > .cck-tabs__list > .cck-tabs__indicator::after`,
      ),
    ).toContain('background-color: var(--cck-tabs-indicator-line-neutral-color)');
    const list = declarationsOf(css, `${ROOT} > .cck-tabs__list`) ?? '';
    expect(list).toContain('flex-flow: row nowrap');
    expect(list).toContain('overflow-x: auto');
    expect(declarationsOf(css, ROOT)).toContain('inline-size: 100%');
  });

  it.each([
    ['sm', 'size-16'],
    ['md', 'size-16'],
    ['lg', 'size-20'],
  ])('size %s: the trigger icon is %s and the trigger gap is trigger-gap', (mode, icon) => {
    expect(size(mode, 'trigger-icon-size')).toBe(ref(icon));
    expect(declarationsOf(css, `${ROOT} > .cck-tabs__list > .cck-tabs__trigger`)).toContain(
      'gap: var(--cck-tabs-trigger-gap)',
    );
  });
});

describe('tabs and tab nav items rendered as a Button or an IconButton', () => {
  const navCss = read('dist', 'components', 'tab-nav.css');
  const skip = ':not(.cck-button, .cck-icon-button)';

  it.each([
    ['tabs', 'trigger', 'data-selected', css],
    ['tab-nav', 'link', 'data-active', navCss],
  ])('keeps the look of a %s %s (color, fill, border, padding, font) off a Button', (block, part, selected, sheet) => {
    const item = `.cck-${block} > .cck-${block}__list > .cck-${block}__${part}`;
    const layout = declarationsOf(sheet, item) ?? '';
    const look = declarationsOf(sheet, `${item}${skip}`) ?? '';
    for (const property of ['display', 'gap', 'min-block-size', 'position', 'z-index']) {
      expect(layout, property).toContain(`${property}:`);
    }
    for (const property of [
      'color',
      'background-color',
      'border',
      'padding-inline',
      'font-size',
      'border-radius',
      'opacity',
    ]) {
      expect(layout, property).not.toContain(`${property}:`);
      if (property !== 'opacity') expect(look, property).toContain(`${property}:`);
    }
    const disabled = `${item}${skip}[data-disabled],\n  ${item}${skip}:disabled`;
    expect(declarationsOf(sheet, disabled)).toContain('opacity:');
    expect(declarationsOf(sheet, `${item}${skip}[${selected}]`)).toContain('color:');
  });

  it.each([
    ['tabs', 'trigger', css],
    ['tab-nav', 'link', navCss],
  ])(
    'keeps the icon size, radius, ring and forced-colors rules of a %s %s off a Button, its state rules aside',
    (_b, part, sheet) => {
      const itemClass = new RegExp(String.raw`\.cck-[\w-]+__${part}(?![\w-])`);
      const rules = [...sheet.matchAll(/([^{}]+)\{([^}]*)\}/g)]
        .map((match) => ({ selector: match[1].trim(), body: match[2] }))
        .filter(
          ({ selector, body }) =>
            itemClass.test(selector) &&
            !selector.includes(`__${part}-label`) &&
            /font-size|border-radius|outline|GrayText|HighlightText/.test(body),
        );
      // The state rules of a Button item name it with `:is()`; every other rule skips it.
      const only = ':is(.cck-button, .cck-icon-button)';
      for (const { selector } of rules)
        for (const one of selector.split(/,(?![^()]*\))/))
          expect(one.includes(skip) || one.includes(only), one).toBe(true);
      expect(rules.filter(({ selector }) => selector.includes(skip)).length).toBeGreaterThan(5);
    },
  );
});

describe.each([
  ['tabs', 'trigger', 'data-selected', css],
  ['tab-nav', 'link', 'data-active', read('dist', 'components', 'tab-nav.css')],
])('the states of a Button or IconButton item in %s', (block, part, selected, sheet) => {
  const list = `.cck-${block} > .cck-${block}__list`;
  const button = `${list} > .cck-${block}__${part}:is(.cck-button, .cck-icon-button)`;
  const current = `${button}[${selected}]`;
  const off = `${current}:is([data-disabled], :disabled)`;
  const forcedColors = sheet.slice(sheet.indexOf('@media (forced-colors: active)'));

  it('hides the indicator only behind a current Button item', () => {
    const has = `${list}:has(> .cck-${block}__${part}:is(.cck-button, .cck-icon-button)[${selected}]) > .cck-${block}__indicator`;
    expect(declarationsOf(sheet, has)).toMatch(/^\s*display: none;\s*$/);
  });

  it('draws the current bar inside the item, in its label color, clipped to its radius', () => {
    expect(declarationsOf(sheet, current)).toContain('overflow: clip');
    const bar = declarationsOf(sheet, `${current}::after`);
    for (const line of [
      'position: absolute',
      'inset-inline: var(--cck-tabs-button-mark-inset)',
      'inset-block-end: 1px',
      'block-size: var(--cck-tabs-indicator-line-width)',
      'background-color: currentColor',
    ])
      expect(bar).toContain(line);
  });

  it('draws the ring inside the item in its label color, and thickens the bar of a current focused one', () => {
    const ring = declarationsOf(sheet, `${button}:focus-visible`);
    expect(ring).toContain('outline: var(--cck-tabs-focus-width) solid currentColor');
    expect(ring).toContain('outline-offset: calc(-1 * (var(--cck-tabs-focus-width) + var(--cck-tabs-focus-offset)))');
    expect(declarationsOf(sheet, `${current}:focus-visible::after`)).toContain(
      'block-size: var(--cck-tabs-button-mark-focus-width)',
    );
  });

  it('paints bar, ring and current border Highlight in forced colors, and GrayText when also disabled', () => {
    expect(declarationsOf(forcedColors, current)).toContain('border-color: Highlight');
    expect(declarationsOf(forcedColors, `${current}::after`)).toContain('background-color: Highlight');
    expect(declarationsOf(forcedColors, `${button}:focus-visible`)).toContain('outline-color: Highlight');
    expect(declarationsOf(forcedColors, off)).toContain('border-color: GrayText');
    expect(declarationsOf(forcedColors, `${off}::after`)).toContain('background-color: GrayText');
    expect(specificity(off)[1]).toBeGreaterThan(specificity(current)[1]);
    expect(specificity(current)[1]).toBeGreaterThan(specificity('.cck-button[data-variant][data-disabled]')[1]);
  });
});

describe.each([
  ['tabs', 'trigger', 'data-selected', css],
  ['tab-nav', 'link', 'data-active', read('dist', 'components', 'tab-nav.css')],
])('the selected plain item of a filled %s in forced colors', (block, part, selected, sheet) => {
  const filled = ':is([data-variant=border], [data-variant=fill], [data-variant=basic])';
  const item = `.cck-${block}${filled} > .cck-${block}__list > .cck-${block}__${part}[${selected}]:not(.cck-button, .cck-icon-button)`;
  const forcedColors = sheet.slice(sheet.indexOf('@media (forced-colors: active)'));

  it('fills the item with Highlight behind a HighlightText label, without the text backplate', () => {
    const fill = declarationsOf(forcedColors, `${item}:not([data-disabled], :disabled)`);
    expect(fill).toContain('background-color: Highlight');
    expect(fill).toContain('color: HighlightText');
    expect(fill).toContain('forced-color-adjust: none');
  });

  it('leaves a disabled item unfilled, with a GrayText label', () => {
    expect(declarationsOf(forcedColors, item)).toBeUndefined();
    const plain = `.cck-${block} > .cck-${block}__list > .cck-${block}__${part}:not(.cck-button, .cck-icon-button)`;
    expect(declarationsOfAll(forcedColors, `${plain}[data-disabled]`)).toContain('color: GrayText');
  });

  it('draws its focus ring in HighlightText, over the Highlight ring of the other items', () => {
    const ring = declarationsOf(forcedColors, `${item}:focus-visible`);
    expect(ring).toContain('outline-color: HighlightText');
    // Inside the Highlight block, not on its edge.
    expect(ring).toContain('outline-offset: calc(-2 * var(--cck-tabs-focus-width))');
    const other = `.cck-${block} > .cck-${block}__list > .cck-${block}__${part}:not(.cck-button, .cck-icon-button):focus-visible`;
    expect(declarationsOf(forcedColors, other)).toContain('outline-color: Highlight;');
    expect(specificity(`${item}:focus-visible`)[1]).toBeGreaterThan(specificity(other)[1]);
  });
});
