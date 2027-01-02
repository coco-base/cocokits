// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  declarationsOf,
  declarationsOfAll,
  outsideReducedMotion,
  read,
  ref,
  selectorsOf,
  specificity,
  splitSelectorList,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

const stylesCss = read('dist', 'styles.css');
const entryCss = read('dist', 'components', 'calendar.css');
const rule = (selector: string): string => declarationsOfAll(entryCss, selector);
const token = (name: string): string | undefined => structureTokenOf('.cck-calendar', `calendar-${name}`);
const forced = entryCss.slice(entryCss.indexOf('@media (forced-colors: active)'));

describe('calendar output', () => {
  it.each(['styles.css', 'components/calendar.css'])('puts the rules of dist/%s inside @layer cocokits', (name) => {
    const css = read('dist', name);
    expect(css).toContain('@layer cocokits {');
    expect(css).toContain('.cck-calendar__cell-trigger');
  });

  it('is part of the whole theme sheet', () => {
    expect(stylesCss).toContain('.cck-calendar__grid');
  });

  it('names only calendar classes, no tag and no other component', () => {
    for (const selector of selectorsOf(entryCss)) {
      expect(selector).toMatch(/^(?::where\()?\.cck-calendar/);
      expect(selector).not.toMatch(/^(cck-|button|table|td|th)/);
    }
  });

  it('emits the tokens on the root class and never on :root', () => {
    expect(tokensCss).toMatch(/\.cck-calendar[^{]*\{[^}]*--cck-calendar-bg:/);
    const blocks = tokensCss.split('  }').filter((block) => block.includes(':root'));
    expect(blocks.join('')).not.toContain('--cck-calendar');
  });

  it('restates the native hidden with display none on every part that sets display', () => {
    for (const part of [
      '.cck-calendar',
      '.cck-calendar__header',
      '.cck-calendar__heading',
      '.cck-calendar__view-trigger-icon',
      '.cck-calendar__cell-trigger',
    ]) {
      expect(rule(`${part}[hidden]`), part).toContain('display: none');
    }
  });

  it('lets a month shrink to its container, so nothing scrolls sideways in a narrow preview', () => {
    expect(rule('.cck-calendar')).not.toContain('min-inline-size');
    expect(rule('.cck-calendar')).toContain('max-inline-size: 100%');
    const grid = rule('.cck-calendar__grid');
    expect(grid).toContain('table-layout: auto');
    expect(grid).toContain('min-inline-size: 0');
    expect(grid).toContain('max-inline-size: 100%');
    expect(grid).toContain('flex: 0 1 auto');
  });

  it('gives the table no percentage width of its own, so the root is as wide as its months', () => {
    const grid = rule('.cck-calendar__grid');
    expect(grid).toMatch(/(?<![\w-])inline-size: auto/);
    expect(grid).not.toMatch(/(?<![\w-])(?:inline-size|width):[^;]*%/);
  });

  it('sizes the columns from the cells: a day wide, four to a row of the same width in month and year', () => {
    expect(rule('.cck-calendar__cell')).toContain('inline-size: var(--cck-calendar-day-size)');
    expect(rule(':where(.cck-calendar:not([data-view=day])) .cck-calendar__cell')).toContain(
      'inline-size: calc(7 * var(--cck-calendar-day-size) / 4)',
    );
    expect(rule('.cck-calendar__head-cell')).toContain('max-inline-size: 0');
  });

  it('uses no motion', () => {
    expect(entryCss).not.toMatch(/transition|animation/);
  });

  it('has no physical left or right', () => {
    expect(outsideReducedMotion(entryCss)).not.toMatch(
      /\b(?:margin|padding|border)-(?:left|right)\b|\b(?:left|right):/,
    );
  });
});

describe('calendar look', () => {
  it('draws the root as the popover content without the shadow', () => {
    const root = rule('.cck-calendar');
    expect(root).toContain('background-color: var(--cck-calendar-bg)');
    expect(root).toContain('border: var(--cck-calendar-border-width) solid var(--cck-calendar-border-color)');
    expect(root).toContain('padding: var(--cck-calendar-padding)');
    expect(root).not.toContain('box-shadow');
    expect(token('bg')).toBe(ref('surface-1'));
  });

  it('gives each month one table of seven day columns, and the header the whole first line', () => {
    expect(rule('.cck-calendar__grid')).toContain('table-layout: auto');
    expect(rule('.cck-calendar__header')).toContain('flex: 0 0 100%');
    expect(rule('.cck-calendar__header')).toContain('contain: inline-size');
    expect(rule('.cck-calendar')).toContain('column-gap: var(--cck-calendar-gap)');
  });

  it('takes back the column gap after the zero-width header, so the root is no wider than its months', () => {
    // The header counts 0 in the fit-content root, but the gap after it counts; half on each side keeps it in place.
    expect(rule('.cck-calendar__header')).toContain('margin-inline: calc(-0.5 * var(--cck-calendar-gap))');
  });

  it('lets a long heading wrap inside the header, so the next button stays in the root', () => {
    expect(rule('.cck-calendar__header')).toContain('min-block-size: var(--cck-calendar-header-height)');
    expect(rule('.cck-calendar__header')).not.toMatch(/(^|;|\s)block-size:/);
    const trigger = rule('.cck-calendar__view-trigger:not(.cck-button, .cck-icon-button)');
    expect(trigger).toContain('min-inline-size: 0');
    expect(trigger).toContain('flex: 0 1 auto');
    expect(rule('.cck-calendar__prev-trigger:not(.cck-button, .cck-icon-button)')).toContain('flex: none');
    expect(trigger).toContain('min-block-size: var(--cck-calendar-view-height)');
    expect(rule('.cck-calendar__heading')).toContain('min-inline-size: 0');
    expect(rule('.cck-calendar__heading')).toContain('overflow-wrap: anywhere');
  });

  it('breaks a long heading into lines of about one length, with the icon after its last word', () => {
    const trigger = rule('.cck-calendar__view-trigger:not(.cck-button, .cck-icon-button)');
    expect(trigger).toContain('display: inline-block');
    expect(trigger).toContain('text-align: center');
    expect(trigger).toContain('text-wrap: balance');
    const icon = rule('.cck-calendar__view-trigger-icon');
    expect(icon).toContain('margin-inline-start: var(--cck-calendar-view-gap)');
    expect(icon).toContain('vertical-align: middle');
  });

  it('centres the lines of a plain heading and keeps it off the buttons as the view button does', () => {
    const heading = rule('.cck-calendar__header > .cck-calendar__heading:not(:first-child, :last-child)');
    expect(heading).toContain('text-align: center');
    expect(heading).toContain('padding-inline: var(--cck-calendar-view-padding-inline)');
  });

  it('spaces the header and wrapped months with one row gap, so a wrapped month never touches the first', () => {
    expect(rule('.cck-calendar')).toContain('row-gap: var(--cck-calendar-header-margin-bottom)');
    expect(rule('.cck-calendar__header')).not.toContain('margin-block-end');
  });

  it('sizes the day from the control size and the weekday from the day', () => {
    expect(token('day-size')).toBe(ref('control-lg'));
    expect(token('weekday-size')).toBe(ref('control-lg'));
    expect(token('nav-size')).toBe(ref('control-sm'));
    expect(token('view-height')).toBe(ref('control-sm'));
    expect(token('header-height')).toBe(ref('control-md'));
  });

  it('gives hover and press to the buttons and the days as a state layer', () => {
    expect(rule('.cck-calendar__cell-trigger:hover:not([data-disabled])')).toContain('color-mix');
    expect(rule('.cck-calendar__cell-trigger:active:not([data-disabled])')).toContain('color-mix');
    expect(
      rule('.cck-calendar__prev-trigger:not(.cck-button, .cck-icon-button):hover:not([data-disabled], :disabled)'),
    ).toContain('color-mix');
  });

  it.each([
    { attribute: '[data-today]', declaration: 'color: var(--cck-calendar-today-color)' },
    { attribute: '[data-selected]', declaration: 'background-color: var(--cck-calendar-selected-bg)' },
    { attribute: '[data-outside-month]', declaration: 'color: var(--cck-calendar-outside-color)' },
    { attribute: '[data-weekend]', declaration: 'color: var(--cck-calendar-weekend-color)' },
    { attribute: '[data-day-tone=holiday]', declaration: 'color: var(--cck-calendar-holiday-color)' },
    { attribute: '[data-unavailable]', declaration: 'text-decoration: line-through' },
  ])('styles a day with $attribute', ({ attribute, declaration }) => {
    expect(rule(`.cck-calendar__cell-trigger${attribute}`)).toContain(declaration);
  });

  it('makes a range end square on its inner side with logical corners', () => {
    expect(rule('.cck-calendar__cell-trigger[data-range-start]:not([data-range-end])')).toContain(
      'border-start-end-radius: 0',
    );
    expect(rule('.cck-calendar__cell-trigger[data-range-end]:not([data-range-start])')).toContain(
      'border-start-start-radius: 0',
    );
  });

  it('fills a day inside a range with the container colors and no rounding', () => {
    const inside = declarationsOf(
      entryCss,
      ':where(.cck-calendar[data-range][data-view=day]) .cck-calendar__cell-trigger[data-selected]:where(:not([data-range-start], [data-range-end]))',
    );
    expect(inside).toContain('background-color: var(--cck-calendar-range-bg)');
    expect(inside).toContain('border-radius: 0');
    expect(token('range-bg')).toBe(ref('brand-container'));
    expect(token('selected-bg')).toBe(ref('brand-color'));
    expect(token('today-color')).toBe(ref('brand-on-container'));
  });

  it('keeps a day of the neighbouring month pale, also today and a holiday', () => {
    const outside = '.cck-calendar__cell-trigger[data-outside-month]';
    expect(rule(outside)).toContain('color: var(--cck-calendar-outside-color)');
    expect(rule(outside)).toContain('font-weight: inherit');
    for (const marked of ['[data-weekend]', '[data-today]', '[data-day-tone=holiday]'])
      expect(entryCss.indexOf(`${outside} {`), marked).toBeGreaterThan(
        entryCss.indexOf(`.cck-calendar__cell-trigger${marked} {`),
      );
  });

  it('fades a disabled day, but not an outside day, and fades a disabled root once', () => {
    expect(rule('.cck-calendar__cell-trigger[data-disabled]:where(:not([data-outside-month]))')).toContain('opacity');
    expect(rule('.cck-calendar[data-disabled]')).toContain('opacity: var(--cck-calendar-disabled-opacity)');
    expect(rule('.cck-calendar[data-disabled] .cck-calendar__cell-trigger[data-disabled]')).toContain('opacity: 1');
    expect(rule('.cck-calendar__cell-trigger[data-disabled]')).toContain('cursor: not-allowed');
  });

  it('draws the focus as an outline from the focus tokens', () => {
    expect(rule('.cck-calendar__cell-trigger:focus-visible')).toContain(
      'outline: var(--cck-calendar-focus-width) solid var(--cck-calendar-focus-color)',
    );
  });
});

describe('calendar look 1', () => {
  it('centres the months of the root', () => {
    expect(rule('.cck-calendar')).toContain('justify-content: center');
  });

  it('clips a long weekday name on one line', () => {
    const head = rule('.cck-calendar__head-cell');
    expect(head).toContain('overflow: hidden');
    expect(head).toContain('white-space: nowrap');
  });

  it.each(['prev', 'next', 'view'])('leaves a Button or Icon button as the %s trigger its own look', (name) => {
    const trigger = `.cck-calendar__${name}-trigger`;
    const scoped = `${trigger}:not(.cck-button, .cck-icon-button)`;
    expect(rule(scoped)).toContain('font: inherit');
    expect(rule(`${scoped}:focus-visible`)).toContain('outline:');
    expect(rule(trigger).replace(rule(scoped), '')).not.toContain('font: inherit');
    expect(rule(`${trigger}[hidden]`)).toContain('display: none');
  });

  it('scopes every header trigger selector except [hidden] with :not(.cck-button, .cck-icon-button)', () => {
    const compounds = selectorsOf(entryCss)
      .flatMap(splitSelectorList)
      .filter((part) => /__(prev|next|view)-trigger(?![\w-])/.test(part));
    expect(compounds.length).toBeGreaterThan(0);
    const unscoped = compounds.filter(
      (part) => !part.includes(':not(.cck-button, .cck-icon-button)') && !part.endsWith('[hidden]'),
    );
    expect(unscoped).toEqual([]);
  });

  it('hides the icon and the pointer of a view trigger that does nothing, but not of a disabled calendar', () => {
    const trigger = '.cck-calendar__view-trigger:not(.cck-button, .cck-icon-button)[data-disabled]:not(:disabled)';
    expect(rule(trigger)).toContain('cursor: default');
    expect(rule(`${trigger} .cck-calendar__view-trigger-icon`)).toContain('display: none');
    expect(entryCss).not.toContain('.cck-calendar:not([data-disabled]) .cck-calendar__view-trigger');
  });

  it('fades a previous or next button out of the bounds, but not one of a disabled calendar', () => {
    for (const name of ['prev', 'next']) {
      const faded = `.cck-calendar__${name}-trigger:not(.cck-button, .cck-icon-button)[data-disabled]:where(:not(:disabled))`;
      expect(rule(faded)).toContain('opacity: var(--cck-calendar-disabled-opacity)');
    }
  });

  it('sizes the default header icons from the token and reaches no icon of its own', () => {
    for (const name of ['prev', 'next']) {
      expect(rule(`.cck-calendar__${name}-trigger:not(.cck-button, .cck-icon-button)`)).toContain(
        'font-size: var(--cck-calendar-nav-icon-size)',
      );
    }
    expect(rule('.cck-calendar__view-trigger-icon')).toContain('font-size: var(--cck-calendar-nav-icon-size)');
    expect(entryCss).not.toContain('cck-svg-icon');
  });
});

/** Above 0 when `a` is more specific than `b`, below 0 when it is less specific, 0 when they weigh the same. */
const compareSpecificity = (a: string, b: string): number => {
  const [x, y] = [specificity(a), specificity(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

/** The selectors (one per list item) of the rules of `css` that pass `test`. */
const cellRule = (css: string, test: (selector: string) => boolean): string[] =>
  [...css.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{[^}]*\}/g)].flatMap((m) => splitSelectorList(m[1])).filter(test);

describe('calendar forced colors', () => {
  const rest = entryCss.slice(0, entryCss.indexOf('@media (forced-colors: active)'));
  const inside = (selector: string): boolean =>
    selector.includes('[data-range]') && selector.includes('[data-selected]');
  const forcedSelected = (hover: boolean) => (selector: string) =>
    selector.includes('[data-range-start]') && selector.includes(':is(') && selector.includes(':hover') === hover;

  it.each([false, true])('does not weigh less than the inside-range rule (hover %s)', (hover) => {
    const insideRules = cellRule(rest, inside).filter((selector) => selector.includes(':hover') === hover);
    const forcedRules = cellRule(forced, forcedSelected(hover));
    expect(insideRules.length).toBeGreaterThan(0);
    expect(forcedRules.length).toBeGreaterThan(0);
    for (const forcedRule of forcedRules) {
      for (const insideRule of insideRules) {
        expect(compareSpecificity(forcedRule, insideRule)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('puts the context of the inside-range rule in :where(), so it adds no weight', () => {
    expect(entryCss).toContain(':where(.cck-calendar[data-range][data-view=day])');
  });

  it('reads a range from the data-range of the root and has no ARIA selector', () => {
    expect(entryCss).not.toContain('[aria-');
  });

  it('uses Highlight for selected and range, CanvasText for today, GrayText for disabled and unavailable', () => {
    expect(forced).toContain('background-color: Highlight');
    expect(forced).toContain('color: HighlightText');
    expect(forced).toContain('solid CanvasText');
    expect(forced).toContain('color: GrayText');
    expect(forced).toContain('outline-color: Highlight');
  });

  const grayRules = [...forced.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{([^}]*)\}/g)]
    .filter((match) => match[1].includes('__cell-trigger') && match[2].includes('color: GrayText'))
    .flatMap((match) => splitSelectorList(match[1]));

  const day = (...attributes: string[]): Element => {
    const element = document.createElement('button');
    element.className = 'cck-calendar__cell-trigger';
    for (const attribute of attributes) element.setAttribute(attribute, '');
    return element;
  };

  it.each(['data-disabled', 'data-unavailable'])('keeps GrayText for a %s day that is not selected', (state) => {
    expect(grayRules.some((selector) => day(state).matches(selector))).toBe(true);
  });

  it.each(
    ['data-selected', 'data-range-start', 'data-range-end'].flatMap((selection) =>
      ['data-disabled', 'data-unavailable'].map((state) => ({ selection, state })),
    ),
  )('sets no GrayText on a $selection day that is $state', ({ selection, state }) => {
    expect(grayRules.filter((selector) => day(selection, state).matches(selector))).toEqual([]);
  });

  /** The `opacity` that the cascade of `css` gives `element`: the most specific matching selector, then the last one. */
  const opacityOf = (css: string, element: Element): string | undefined =>
    [...css.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{([^}]*)\}/g)]
      .flatMap((match) => {
        const value = /(?<![\w-])opacity:\s*([^;]+?)\s*(?:;|$)/.exec(match[2])?.[1];
        return value ? splitSelectorList(match[1]).map((selector) => ({ selector, value })) : [];
      })
      .filter(({ selector }) => element.matches(selector))
      // A stable sort keeps the source order between selectors that weigh the same.
      .sort((a, b) => compareSpecificity(a.selector, b.selector))
      .at(-1)?.value;

  const pageButton = (name: 'prev' | 'next'): Element => {
    const element = document.createElement('button');
    element.className = `cck-calendar__${name}-trigger`;
    element.setAttribute('data-disabled', '');
    return element;
  };

  it.each([
    { name: 'a disabled day', element: day('data-disabled') },
    { name: 'a disabled selected day', element: day('data-disabled', 'data-selected') },
    { name: 'a disabled range end', element: day('data-disabled', 'data-selected', 'data-range-end') },
    { name: 'an unavailable day', element: day('data-unavailable') },
    { name: 'an out-of-bounds previous button', element: pageButton('prev') },
    { name: 'an out-of-bounds next button', element: pageButton('next') },
  ])('computes opacity 1 for $name', ({ element }) => {
    expect(opacityOf(entryCss, element)).toBe('1');
  });

  it.each([
    { name: 'a disabled day', element: day('data-disabled') },
    { name: 'an out-of-bounds previous button', element: pageButton('prev') },
    { name: 'an out-of-bounds next button', element: pageButton('next') },
  ])('fades $name outside forced colors', ({ element }) => {
    expect(opacityOf(rest, element)).toBe('var(--cck-calendar-disabled-opacity)');
  });
});
