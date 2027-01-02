import { describe, expect, it } from 'vitest';
import {
  declarationsInList,
  declarationsOf,
  read,
  ref,
  sizePx,
  sizeTokenOf,
  specificity,
  structureTokenOf,
  tokensCss,
} from './css-test-helpers';

const inputTokens = JSON.parse(read('src', 'tokens', 'input.tokens.json')) as TokenFile;

interface TokenFile {
  collections: { name: string; tokens: { name: string; valuesByMode: Record<string, string> }[] }[];
}

/** The Date field, the Date picker, the Time field and the Time picker share one mixin: the same assertions run on each, with the name of the block. */
export function describeSegmentedFieldCss(block: 'date-field' | 'date-picker' | 'time-field' | 'time-picker'): void {
  describe(`${block} theme`, () => {
    const root = `.cck-${block}`;
    const segment = `${root}__segment`;
    const css = read('dist', 'components', `${block}.css`);
    const forced = css.split('@media (forced-colors: active)')[1] ?? '';
    const tokens = JSON.parse(read('src', 'tokens', `${block}.tokens.json`)) as TokenFile;
    const own = (name: string): string | undefined => structureTokenOf(root, `${block}-${name}`);

    it('puts the rules inside @layer cocokits and into the whole theme', () => {
      expect(css).toContain('@layer cocokits {');
      expect(css.indexOf('@layer cocokits {')).toBeLessThan(css.indexOf(root));
      expect(read('dist', 'styles.css')).toContain(`${root} {`);
    });

    it('has the size modes sm, md and lg, md by default, and the heights of the Input', () => {
      for (const [mode, step] of [
        ['sm', 'control-sm'],
        ['md', 'control-md'],
        ['lg', 'control-lg'],
      ]) {
        expect(sizeTokenOf(root, mode, `${block}-height`), mode).toBe(ref(step));
      }
      expect(tokensCss).toContain(`${root}, ${root}[data-size=md] {`);
    });

    it('points every box token at the same base token as the same key of the Input', () => {
      const box = (file: TokenFile): Record<string, Record<string, string>> =>
        Object.fromEntries(
          file.collections.flatMap(({ name, tokens: list }) =>
            list.map((token) => [`${name.split(' / ')[1]}#${token.name}`, token.valuesByMode] as const),
          ),
        );
      const mine = box(tokens);
      for (const [key, values] of Object.entries(box(inputTokens))) expect(mine[key], key).toEqual(values);
    });

    it('draws the standalone box with the tokens, as the Input does', () => {
      const rule = declarationsOf(css, root) ?? '';
      for (const line of [
        `min-block-size: var(--cck-${block}-height)`,
        `padding-inline: var(--cck-${block}-padding-inline)`,
        `border: var(--cck-${block}-border-width) solid var(--cck-${block}-border-color)`,
        `border-radius: var(--cck-${block}-radius)`,
        `background-color: var(--cck-${block}-bg)`,
      ]) {
        expect(rule).toContain(line);
      }
    });

    it('shows the facts of the root: hover, invalid, read-only, disabled and focused', () => {
      expect(declarationsOf(css, `${root}:where([data-invalid])`)).toContain(
        `border-color: var(--cck-${block}-invalid-border-color)`,
      );
      expect(declarationsOf(css, `${root}:where([data-readonly])`)).toContain(
        `background-color: var(--cck-${block}-readonly-bg)`,
      );
      const disabled = declarationsOf(css, `${root}:where([data-disabled])`) ?? '';
      expect(disabled).toContain(`opacity: var(--cck-${block}-disabled-opacity)`);
      expect(css.indexOf(`${root}:where([data-disabled]) {`)).toBeGreaterThan(
        css.indexOf(`${root}:where([data-invalid]) {`),
      );
      const focused = declarationsOf(css, `${root}:where([data-focused])`) ?? '';
      expect(focused).toContain('border-color: var(--_focus)');
      expect(focused).toContain(`box-shadow: 0 0 0 var(--cck-${block}-focus-ring-width)`);
    });

    it('is borderless inside a Form field input wrapper', () => {
      const rule = declarationsOf(css, `.cck-form-field__input-wrapper > ${root}`) ?? '';
      for (const line of ['border: 0', 'background-color: transparent', 'box-shadow: none', 'padding: 0']) {
        expect(rule).toContain(line);
      }
    });

    it('shows the focused segment on :focus-visible: the fill and a focus ring drawn inside it', () => {
      expect(css).not.toContain(`${segment}:focus {`);
      const rule = declarationsOf(css, `${segment}:focus-visible`) ?? '';
      expect(rule).toContain(`outline: var(--cck-${block}-focus-ring-width) solid var(--cck-${block}-focus-color)`);
      expect(rule).toContain(`outline-offset: calc(-1 * var(--cck-${block}-focus-ring-width))`);
      // The ring color is the shared focus color, measured on the box background in contrast.test.ts.
      expect(own('focus-color')).toBe(ref('focus-2'));
      expect(rule).toContain(`background-color: var(--cck-${block}-segment-focus-bg)`);
      expect(rule).toContain(`color: var(--cck-${block}-segment-focus-text-color)`);
      expect(declarationsOf(css, segment)).toContain('outline: none');
      expect(own('segment-focus-bg')).toBe(ref('brand-container'));
      expect(own('segment-focus-text-color')).toBe(ref('brand-on-container'));
    });

    it('pads a segment by the ring drawn inside it at least, so the ring covers no part of the text', () => {
      expect(declarationsOf(css, segment)).toContain(`padding-inline: var(--cck-${block}-segment-padding-inline)`);
      // The ring is offset inwards by its whole width (the assertion above), so all of it is inside the segment.
      expect(sizePx(own('segment-padding-inline'))).toBeGreaterThanOrEqual(sizePx(own('focus-ring-width')));
    });

    it('sets the segment look: tabular numbers, a hidden caret, the small radius', () => {
      const rule = declarationsOf(css, segment) ?? '';
      expect(rule).toContain('font-variant-numeric: tabular-nums');
      expect(rule).toContain('caret-color: transparent');
      expect(rule).toContain('box-sizing: border-box');
      expect(own('segment-radius')).toBe(ref('radius-xs'));
    });

    it('keeps a segment at least 24px each way, the pointer target size', () => {
      const rule = declarationsOf(css, segment) ?? '';
      expect(rule).toContain(`min-block-size: var(--cck-${block}-segment-min-size)`);
      expect(rule).toContain(`min-inline-size: var(--cck-${block}-segment-min-size)`);
      expect(own('segment-min-size')).toBe(ref('size-24'));
    });

    it('puts the text in the middle of a segment that is higher than its line', () => {
      expect(declarationsOf(css, segment)).toContain(
        `padding-block: max(0px, (var(--cck-${block}-segment-min-size) - var(--cck-${block}-line-height) * 1em) / 2)`,
      );
    });

    it('colors a segment without a value and the separators of an empty field with the placeholder token', () => {
      expect(declarationsOf(css, `${segment}:where([data-placeholder])`)).toContain(
        `color: var(--cck-${block}-placeholder-color)`,
      );
      expect(
        declarationsOf(css, `${root}:where(:not([data-filled])) > ${segment}:where([data-type=literal])`),
      ).toContain(`color: var(--cck-${block}-placeholder-color)`);
      expect(own('placeholder-color')).toBe(ref('text-3'));
    });

    it('uses a stronger placeholder color on the read-only fill, so the contrast stays at 4.5:1', () => {
      const rule = css.slice(css.indexOf(`:where(${root}[data-readonly]) ${segment}:where([data-placeholder]),`));
      expect(rule.slice(0, rule.indexOf('}'))).toContain(
        `:where(:not([data-filled])) > ${segment}:where([data-type=literal]) {\n    color: var(--cck-${block}-readonly-placeholder-color)`,
      );
      expect(own('readonly-placeholder-color')).toBe(ref('text-2'));
    });

    it('keeps the focus text color on a focused empty segment of a read-only field', () => {
      const empty = [
        ...css.matchAll(/^\s*([^\n{}]*\[data-readonly\][^\n{}]*__segment:where\(\[data-placeholder\]\))/gm),
      ];
      expect(empty).toHaveLength(1);
      const selector = empty[0]?.[1] ?? '';
      expect(declarationsInList(css, selector)).toContain(`var(--cck-${block}-readonly-placeholder-color)`);
      // The focus rule comes first in the sheet, so it wins only with a higher specificity.
      expect(specificity(`${segment}:focus-visible`)[1]).toBeGreaterThan(specificity(selector)[1]);
    });

    it('has a forced-colors block: Highlight on the focused segment, CanvasText and GrayText on the box', () => {
      expect(declarationsOf(forced, `${segment}:focus-visible`)).toContain('background-color: Highlight');
      expect(declarationsOf(forced, `${segment}:focus-visible`)).toContain('color: HighlightText');
      expect(declarationsOf(forced, `${segment}:focus-visible`)).toContain('outline-color: Highlight');
      expect(declarationsOf(forced, root)).toContain('border-color: CanvasText');
      expect(declarationsOf(forced, `${root}:where([data-disabled])`)).toContain('border-color: GrayText');
    });

    it('sets no motion of its own outside the no-preference media query', () => {
      expect(css.replace(/@media \(prefers-reduced-motion: no-preference\)[^}]*\}/g, '')).not.toContain('transition');
    });
  });
}
