import { describe, expect, it } from 'vitest';
import { cocokitsThemeConfig, optionParents } from '../src/index';
import {
  declarationsInList,
  declarationsOf,
  declarationsOfAll,
  outsideReducedMotion,
  read,
  ref,
  sizePx,
  structureTokenOf,
  tokenOf,
} from './css-test-helpers';
import { describeSegmentedFieldCss } from './segmented-field-css';

describeSegmentedFieldCss('time-picker');

describe('time-picker theme: trigger, list and options', () => {
  const css = read('dist', 'components', 'time-picker.css');
  const own = (name: string): string | undefined => structureTokenOf('.cck-time-picker', `time-picker-${name}`);
  const forced = css.split('@media (forced-colors: active)').pop() ?? '';

  it('has the size option on the root, md by default, inherited from the Form field', () => {
    const { size } = cocokitsThemeConfig.components['time-picker'];
    expect(size.values).toEqual(['sm', 'md', 'lg']);
    expect(size.default).toBe('md');
    expect(size.partNames).toEqual(['root']);
    expect(optionParents['time-picker']).toEqual({ size: ['form-field'] });
  });

  it('has the indicator option on the content: checkmark by default, or none', () => {
    const { indicator } = cocokitsThemeConfig.components['time-picker'];
    expect(indicator.attrName).toBe('indicator');
    expect(indicator.values).toEqual(['checkmark', 'none']);
    expect(indicator.default).toBe('checkmark');
    expect(indicator.partNames).toEqual(['content']);
  });

  it('names the clock for the trigger and the check for the selected option', () => {
    expect(cocokitsThemeConfig.components['time-picker'].icons).toEqual({
      triggerIcon: 'clock',
      optionIndicator: 'check',
    });
  });

  it('colors the empty segments and their separators as a placeholder, a stronger one on the read-only fill', () => {
    const literal = '> .cck-time-picker__segment:where([data-type=literal])';
    const placeholder = 'color: var(--cck-time-picker-placeholder-color)';
    const readonly = 'color: var(--cck-time-picker-readonly-placeholder-color)';
    expect(
      declarationsInList(css, `:where(.cck-time-picker:not([data-filled]) > .cck-time-picker__field) ${literal}`),
    ).toContain(placeholder);
    for (const selector of [
      ':where(.cck-time-picker[data-readonly]) .cck-time-picker__segment:where([data-placeholder])',
      `:where(.cck-time-picker[data-readonly]:not([data-filled]) > .cck-time-picker__field) ${literal}`,
    ])
      expect(declarationsInList(css, selector), selector).toContain(readonly);
  });

  it('draws the trigger as a quiet round button of at least 24 by 24 px', () => {
    const rule = declarationsOf(css, '.cck-time-picker__trigger') ?? '';
    expect(rule).toContain('min-inline-size: var(--cck-time-picker-trigger-size)');
    expect(rule).toContain('min-block-size: var(--cck-time-picker-trigger-size)');
    expect(rule).toContain('border: 0');
    expect(rule).toContain('background-color: transparent');
    expect(rule).not.toContain('rotate');
    expect(sizePx(own('trigger-size'))).toBeGreaterThanOrEqual(24);
  });

  it('fills the trigger on hover and while the list is open, and shows a focus ring', () => {
    const hover =
      declarationsOf(
        css,
        '.cck-time-picker__trigger:where(:hover:not(:disabled)), .cck-time-picker__trigger:where([data-state=open]:not(:disabled))',
      ) ?? '';
    expect(hover).toContain('background-color: var(--cck-time-picker-trigger-hover-bg)');
    const focus = declarationsOf(css, '.cck-time-picker__trigger:focus-visible') ?? '';
    expect(focus).toContain(
      'outline: var(--cck-time-picker-focus-ring-width) solid var(--cck-time-picker-focus-color)',
    );
    expect(focus).toContain('outline-offset: 0');
    expect(focus).not.toContain('outline: none');
    expect(own('focus-color')).toBe(structureTokenOf('.cck-date-picker', 'date-picker-focus-color'));
    expect(css).not.toContain('.cck-time-picker__trigger-icon {\n    rotate');
  });

  it('sizes the trigger icon per size like the Select dropdown icon', () => {
    expect(declarationsOf(css, '.cck-time-picker__trigger-icon')).toContain(
      'font-size: var(--cck-time-picker-icon-size)',
    );
    for (const [mode, step] of [
      ['sm', 'size-16'],
      ['md', 'size-16'],
      ['lg', 'size-20'],
    ]) {
      expect(tokenOf(`.cck-time-picker[data-size=${mode}]`, 'time-picker-icon-size'), mode).toBe(ref(step));
    }
    expect(own('trigger-color')).toBe(ref('text-3'));
  });

  it('gets its list from the shared option-list rules, with no option rule of its own but the digits and the least width', () => {
    const source = read('src', 'styles', 'components', '_time-picker.scss');
    expect(source).toContain("option-list.rules('time-picker')");
    expect(source).toContain("segmented-field.rules('time-picker')");
    expect(source.match(/__option[a-z-]*\s*\{/g)).toEqual(['__option {', '__option-content {']);
    expect(declarationsOfAll(css, '.cck-time-picker__option')).toContain('font-variant-numeric: tabular-nums');
    // Wide enough for the longest time; a longer text of the author wraps, so it never leaves a phone.
    expect(declarationsOfAll(css, '.cck-time-picker__option-content')).toContain('min-inline-size: 11ch');
    expect(declarationsOfAll(css, '.cck-time-picker__option')).not.toContain('white-space');
    expect(declarationsOf(css, '.cck-time-picker__content')).toContain(
      'scroll-padding-block: var(--cck-time-picker-content-padding)',
    );
    expect(declarationsOf(css, '.cck-time-picker__content')).toContain(
      'max-block-size: min(var(--cck-time-picker-content-max-height, 220px)',
    );
    expect(declarationsOf(css, '.cck-time-picker__option[data-highlighted]')).toContain(
      'background-color: var(--cck-time-picker-option-highlight-bg)',
    );
    expect(css).toContain('.cck-time-picker__content[data-indicator=none] .cck-time-picker__option[data-selected]');
  });

  it('points the list tokens at the base tokens of the Select list', () => {
    const selectOf = (name: string): string | undefined => structureTokenOf('.cck-select', `select-${name}`);
    for (const name of ['content-bg', 'content-radius', 'content-shadow', 'option-highlight-bg', 'indicator-size']) {
      expect(structureTokenOf('.cck-time-picker', `time-picker-${name}`), name).toBe(selectOf(name));
    }
  });

  it('has the forced-colors look of the trigger and no motion outside the no-preference query', () => {
    expect(declarationsOf(forced, '.cck-time-picker__trigger')).toContain('color: ButtonText');
    expect(declarationsOf(forced, '.cck-time-picker__trigger:focus-visible')).toContain('solid Highlight');
    expect(forced).toContain('GrayText');
    expect(outsideReducedMotion(css)).not.toMatch(/animation:|transition:/);
  });

  it('draws the highlighted option and the focused segment on their Highlight fill in forced colors', () => {
    // System colors and forced-color-adjust are only written in forced-colors blocks. Without the latter the browser
    // draws a Canvas backplate behind the text, over the fill.
    for (const selector of ['.cck-time-picker__option[data-highlighted]', '.cck-time-picker__segment:focus-visible']) {
      const rules = declarationsOfAll(css, selector);
      expect(rules, selector).toContain('forced-color-adjust: none');
      expect(rules, selector).toContain('background-color: Highlight;');
      expect(rules, selector).toContain('color: HighlightText;');
    }
    // The indicator sets its own color; it inherits forced-color-adjust from the option.
    const indicator = '.cck-time-picker__option[data-highlighted] .cck-time-picker__option-indicator';
    expect(declarationsOf(css, indicator)).toContain('color: HighlightText');
  });

  it('is borderless inside a Form field and is one of its box controls', () => {
    const controls = read('src', 'styles', 'components', '_form-field-controls.scss').split('\n');
    expect(controls.filter((line) => line === "  '.cck-time-picker',")).toHaveLength(2);
    expect(read('dist', 'components', 'form-field.css')).toContain('> .cck-time-picker');
  });
});
