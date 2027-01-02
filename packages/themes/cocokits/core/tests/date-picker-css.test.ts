import { describe, expect, it } from 'vitest';
import {
  declarationsInList,
  declarationsOf,
  declarationsOfAll,
  read,
  ref,
  selectorsOf,
  structureTokenOf,
  tokenOf,
  tokensCss,
} from './css-test-helpers';
import { describeSegmentedFieldCss } from './segmented-field-css';

// The box, the segments and the states are the shared rules of a segmented field.
describeSegmentedFieldCss('date-picker');

describe('date-picker theme: the parts of the picker', () => {
  const css = read('dist', 'components', 'date-picker.css');
  // The first forced-colors block is the shared one of the segmented field; the picker's own parts are in the last.
  const forced = css.split('@media (forced-colors: active)').at(-1) ?? '';
  const trigger = '.cck-date-picker__trigger';
  const token = (name: string): string | undefined => structureTokenOf('.cck-date-picker', `date-picker-${name}`);

  it('keeps a single picker on one line and wraps only a range, told by its separator', () => {
    expect(declarationsOfAll(css, '.cck-date-picker')).not.toContain('flex-wrap');
    expect(declarationsOf(css, '.cck-date-picker:has(> .cck-date-picker__separator)')).toContain('flex-wrap: wrap');
  });

  it('gives a range the space of one line above and below, so its first line keeps off the border', () => {
    const rule = declarationsOf(css, '.cck-date-picker:has(> .cck-date-picker__separator)') ?? '';
    expect(rule).toMatch(/padding-block: max\(\s*0px,/);
    for (const name of ['height', 'border-width', 'trigger-size']) {
      expect(rule, name).toContain(`var(--cck-date-picker-${name})`);
    }
  });

  it('keeps a token space between the last field and the trigger, also in a box as wide as its content', () => {
    const rule = declarationsOf(css, '.cck-date-picker__field:not(:has(~ .cck-date-picker__field))');
    expect(rule).toContain('margin-inline-end: var(--cck-date-picker-trigger-gap)');
    expect(token('trigger-gap')).toBe(ref('spacing-4'));
  });

  it('colors the separators of a field with an empty segment as its placeholders, each field of a range by itself', () => {
    expect(
      declarationsOf(
        css,
        ':where(.cck-date-picker__field:has(> .cck-date-picker__segment[data-placeholder])) > .cck-date-picker__segment:where([data-type=literal])',
      ),
    ).toContain('color: var(--cck-date-picker-placeholder-color)');
  });

  it('gives the empty segments and their separators the stronger placeholder on the read-only fill', () => {
    for (const selector of [
      ':where(.cck-date-picker[data-readonly]) .cck-date-picker__segment:where([data-placeholder])',
      ':where(.cck-date-picker[data-readonly] .cck-date-picker__field:has(> .cck-date-picker__segment[data-placeholder])) > .cck-date-picker__segment:where([data-type=literal])',
    ])
      expect(declarationsInList(css, selector), selector).toContain(
        'color: var(--cck-date-picker-readonly-placeholder-color)',
      );
  });

  it('draws the focused segment without the backplate in forced colors, so its text shows', () => {
    const shared = css.split('@media (forced-colors: active)')[1] ?? '';
    const rule = declarationsOf(shared, '.cck-date-picker__segment:focus-visible') ?? '';
    for (const line of ['forced-color-adjust: none', 'background-color: Highlight', 'color: HighlightText']) {
      expect(rule).toContain(line);
    }
  });

  it('keeps the trigger at least 24 px, a quiet button at the end of the box', () => {
    const rule = declarationsOf(css, trigger) ?? '';
    expect(rule).toContain('min-inline-size: var(--cck-date-picker-trigger-size)');
    expect(rule).toContain('min-block-size: var(--cck-date-picker-trigger-size)');
    expect(rule).toContain('margin-inline-start: auto');
    expect(rule).toContain('background-color: transparent');
    expect(token('trigger-size')).toBe(ref('size-24'));
    expect(token('trigger-radius')).toBe(ref('radius-sm'));
    expect(token('trigger-color')).toBe(ref('text-3'));
    expect(token('trigger-hover-color')).toBe(ref('text-1'));
  });

  it('gives the trigger a hover and open look, a pressed look, a focus ring and a disabled look', () => {
    expect(declarationsOf(css, `${trigger}:where(:hover, [data-state=open])`)).toContain(
      'color: var(--cck-date-picker-trigger-hover-color)',
    );
    expect(declarationsOf(css, `${trigger}:where(:active)`)).toContain('var(--cck-date-picker-trigger-active-mix)');
    expect(declarationsOf(css, `${trigger}:focus-visible`)).toContain(
      'outline: var(--cck-date-picker-focus-ring-width) solid var(--cck-date-picker-focus-color)',
    );
    const disabled = declarationsOf(css, `${trigger}:disabled`) ?? '';
    expect(disabled).toContain('opacity: var(--cck-date-picker-disabled-opacity)');
    expect(disabled).toContain('cursor: not-allowed');
    expect(css.indexOf(`${trigger}:disabled {`)).toBeGreaterThan(css.indexOf(`${trigger}:where(:active) {`));
  });

  it('sizes the icon by the size mode and restates [hidden] on the parts that set display', () => {
    expect(declarationsOf(css, '.cck-date-picker__trigger-icon')).toContain(
      'font-size: var(--cck-date-picker-trigger-icon-size)',
    );
    for (const part of ['.cck-date-picker__field', trigger, '.cck-date-picker__trigger-icon']) {
      expect(declarationsOf(css, `${part}[hidden]`), part).toContain('display: none');
    }
  });

  it('puts the separator in the placeholder color with inline padding', () => {
    const rule = declarationsOf(css, '.cck-date-picker__separator') ?? '';
    expect(rule).toContain('padding-inline: var(--cck-date-picker-separator-padding-inline)');
    expect(rule).toContain('color: var(--cck-date-picker-separator-color)');
    expect(token('separator-color')).toBe(ref('text-3'));
    // At least the space around the slash inside a date, so the two dates do not run together.
    expect(token('separator-padding-inline')).toBe(ref('spacing-5'));
  });

  it('shows the focus look of the box while the popup is open', () => {
    const rule = declarationsOf(css, '.cck-date-picker:where([data-state=open])') ?? '';
    expect(rule).toContain('border-color: var(--_focus)');
    expect(rule).toContain('box-shadow: 0 0 0 var(--cck-date-picker-focus-ring-width)');
  });

  it('lifts the width cap of the Popover with two classes of the content, so the order of the sheets is free', () => {
    const rule = declarationsOf(css, '.cck-date-picker__content.cck-popover__content') ?? '';
    expect(rule).toContain('max-inline-size: calc(100vw - 2 * var(--cck-date-picker-content-gutter))');
    expect(rule).toContain('box-sizing: border-box');
    expect(rule).not.toMatch(/320/);
    // The Popover rule has one class, so the two-class rule wins whichever sheet comes last.
    const popover = read('dist', 'components', 'popover.css');
    expect(declarationsOf(popover, '.cck-popover__content')).toContain('max-inline-size: min(');
    expect(declarationsOf(css, '.cck-popover__content')).toBeUndefined();
  });

  it('resolves the viewport bound on a content element outside the root, where the popup is portaled', () => {
    // What an element with only the two content classes, in the document body, inherits and declares.
    const matching = [':root', '.cck-date-picker__content', '.cck-popover__content'];
    const inherited = new Map(
      [...tokensCss.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{([^}]*)\}/g)]
        .filter(([, selectors]) => selectors.split(',').some((item) => matching.includes(item.trim())))
        .flatMap(([, , body]) => [...body.matchAll(/--cck-([\w-]+):\s*([^;]+);/g)])
        .map(([, name, value]) => [name, value] as const),
    );
    const resolve = (value: string): string =>
      value.replace(/var\(--cck-([\w-]+)\)/g, (_, name: string) => resolve(inherited.get(name) ?? 'UNSET'));
    const rule = declarationsOf(css, '.cck-date-picker__content.cck-popover__content') ?? '';
    const bound = /max-inline-size: ([^;]+);/.exec(rule)?.[1] ?? '';
    expect(resolve(bound)).toMatch(/^calc\(100vw - 2 \* \d+px\)$/);
    expect(tokenOf('.cck-date-picker__content', 'date-picker-content-gutter')).toBe(ref('spacing-5'));
    expect(token('content-gutter')).toBeUndefined();
  });

  it('flattens the Calendar inside the popup: no border, no padding, no fill, no radius', () => {
    const rule = declarationsOf(css, '.cck-date-picker__content > .cck-calendar') ?? '';
    for (const line of ['padding: 0', 'border: 0', 'border-radius: 0', 'background-color: transparent']) {
      expect(rule).toContain(line);
    }
  });

  it('keeps the months of the Calendar at their own width, so a popup as wide as the field does not squeeze them', () => {
    expect(declarationsOf(css, '.cck-date-picker__content > .cck-calendar')).toContain('inline-size: max-content');
  });

  it('adds trigger rules in forced colors and names no class of another block but the Popover and Calendar', () => {
    expect(declarationsOf(forced, `${trigger}:focus-visible`)).toContain('outline-color: Highlight');
    expect(declarationsOf(forced, `${trigger}:disabled`)).toContain('color: GrayText');
    const foreign = selectorsOf(css)
      .flatMap((selector) => selector.match(/\.cck-[\w-]+/g) ?? [])
      .filter((name) => !/^\.cck-(date-picker|popover__content|calendar|form-field__input-wrapper)/.test(name));
    expect(foreign).toEqual([]);
  });

  it('joins the control lists of the Form field: a box control, a focus-fact control and an open picker', () => {
    const wrapper = read('dist', 'components', 'form-field.css');
    expect(wrapper).toContain('> .cck-date-picker');
    expect(wrapper).toContain('.cck-date-picker[data-state=open]');
  });
});
