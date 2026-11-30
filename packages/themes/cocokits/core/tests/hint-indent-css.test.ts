import { describe, expect, it } from 'vitest';
import { declarationsOf, read, sizeTokenOf, structureTokenOf } from './css-test-helpers';

const SIZES = ['sm', 'md', 'lg'] as const;
const NOT_BEFORE = ':where(:not([data-label-position=before]))';

/** Each choice control, the token that sizes the part before its label text and the rule's selector. */
const CONTROLS = [
  { block: 'checkbox', size: 'box-size', selector: `.cck-checkbox${NOT_BEFORE} + .cck-hint` },
  { block: 'radio', size: 'box-size', selector: `.cck-radio${NOT_BEFORE} + .cck-hint` },
  { block: 'switch', size: 'track-width', selector: `.cck-switch${NOT_BEFORE}:not([data-variant=rail]) + .cck-hint` },
] as const;

const cssOf = (block: string): string => read('dist', 'components', `${block}.css`);

describe.each(CONTROLS)('a Hint right after a $block', ({ block, size, selector }) => {
  const css = cssOf(block);

  it('starts where the label text starts: the width of the box and the gap, from its own tokens', () => {
    expect(declarationsOf(css, selector)).toContain(
      `margin-inline-start: calc(var(--cck-${block}-${size}) + var(--cck-${block}-gap))`,
    );
  });

  it.each(SIZES)('has both tokens at size %s', (mode) => {
    expect(sizeTokenOf(`.cck-${block}`, mode, `${block}-${size}`)).toMatch(/^var\(--cck-size-\d+\)$/);
    expect(structureTokenOf(`.cck-${block}`, `${block}-gap`)).toMatch(/^var\(--cck-/);
  });

  it('is not indented with the label before the control', () => {
    const rules = [...css.matchAll(/([^{}]+)\{[^}]*\}/g)].filter((rule) => rule[1].includes('+ .cck-hint'));
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) expect(rule[1]).toContain(NOT_BEFORE);
  });

  it('reads only its own tokens, sits in its own file and not in the Hint', () => {
    const rules = [...css.matchAll(/[^{}]+\+ \.cck-hint[^{]*\{([^}]*)\}/g)].map((rule) => rule[1]).join('');
    const names = [...rules.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name.startsWith(`--cck-${block}-`), name).toBe(true);
    expect(read('src', 'styles', 'components', `_${block}.scss`)).toContain('+ .cck-hint');
    expect(read('src', 'styles', 'components', '_hint.scss')).not.toContain(`.cck-${block}`);
  });
});

describe('a Hint right after a rail Switch', () => {
  it('starts after the rail track, which is narrower than the pill', () => {
    const selector = `.cck-switch${NOT_BEFORE}[data-variant=rail] + .cck-hint`;
    expect(declarationsOf(cssOf('switch'), selector)).toContain(
      'margin-inline-start: calc(var(--cck-switch-rail-track-width) + var(--cck-switch-gap))',
    );
    for (const mode of SIZES) {
      expect(sizeTokenOf('.cck-switch', mode, 'switch-rail-track-width')).toMatch(/^var\(--cck-size-\d+\)$/);
    }
  });
});
