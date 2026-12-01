import { describe, expect, it } from 'vitest';
import { read, sizePx, sizeTokenOf, structureTokenOf, tokensCss } from './css-test-helpers';

const SIZES = ['sm', 'md', 'lg'] as const;
type Size = (typeof SIZES)[number];
const LABEL_BEFORE = ':where(:not([data-label-position=before]))';

/** Each choice control (and variant), the token that sizes the part before its label text. */
const CONTROLS = [
  { name: 'checkbox', block: 'checkbox', rail: false, size: 'box-size' },
  { name: 'radio', block: 'radio', rail: false, size: 'box-size' },
  { name: 'switch', block: 'switch', rail: false, size: 'track-width' },
  { name: 'rail switch', block: 'switch', rail: true, size: 'rail-track-width' },
] as const;

const cssOf = (block: string): string => read('dist', 'components', `${block}.css`);

/** The `--cck-<block>-*` variables the Hint right after `<block>` at `size` has: what the sheet sets on `.cck-<block>[data-size] + .cck-hint`. */
function variablesOnHint(block: string, size: Size): Map<string, string> {
  const own = new Map<string, string>();
  const items = [...tokensCss.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{([^}]*)\}/g)].flatMap(([, selectors, body]) =>
    selectors.split(',').flatMap((item) => {
      const [control, hint] = item.split(' + ').map((part) => part.trim());
      const isHint = hint === '.cck-hint' && control.startsWith(`.cck-${block}`);
      return isHint ? [{ sized: /\[data-size=(\w+)\]/.exec(control)?.[1], body }] : [];
    }),
  );
  // The cascade: a size's own rule is more specific than the default rule.
  for (const { body } of [...items.filter((item) => !item.sized), ...items.filter((item) => item.sized === size)]) {
    for (const [, name, value] of body.matchAll(/(--cck-[\w-]+): ([^;]+);/g)) own.set(name, value);
  }
  return own;
}

/** The pixels of a value: a `var()` chain through the Hint's own variables and then the token sheet's `px` values. */
function pxOf(value: string, own: Map<string, string>): number {
  const name = /^var\((--cck-[\w-]+)\)$/.exec(value.trim())?.[1];
  if (name === undefined) return Number.NaN;
  const next = own.get(name) ?? new RegExp(`${name}: ([^;]+);`).exec(tokensCss)?.[1];
  return /^[\d.]+px$/.test(next ?? '') ? Number.parseFloat(next ?? '') : pxOf(next ?? '', own);
}

/**
 * The `padding-inline-start`, in px, that a Hint right after the control computes at `size`: the rule that matches
 * (the rail rule for a rail Switch), with each `var()` resolved only from what the sheet sets on the Hint itself.
 */
function hintPadding(block: string, rail: boolean, size: Size): number {
  const rule = [...cssOf(block).matchAll(/([^{}]*\+ \.cck-hint)\s*\{([^}]*)\}/g)].find(
    ([, selector]) =>
      selector.includes(LABEL_BEFORE) &&
      selector.replace(':not([data-variant=rail])', '').includes('[data-variant=rail]') === rail &&
      !selector.includes('[data-size='),
  );
  const padding = /padding-inline-start: calc\((var\([^)]+\)) \+ (var\([^)]+\))\)/.exec(rule?.[2] ?? '');
  if (!padding) throw new Error(`${block}: no Hint indent rule`);
  const own = variablesOnHint(block, size);
  return pxOf(padding[1], own) + pxOf(padding[2], own);
}

describe.each(CONTROLS)('a Hint right after a $name', ({ block, rail, size }) => {
  it.each(SIZES)('computes the width of the box (or track) plus the gap at size %s', (mode) => {
    const box = sizePx(sizeTokenOf(`.cck-${block}`, mode, `${block}-${size}`));
    const gap = pxOf(structureTokenOf(`.cck-${block}`, `${block}-gap`) ?? '', new Map());
    expect(box).toBeGreaterThan(0);
    expect(gap).toBeGreaterThan(0);
    expect(hintPadding(block, rail, mode)).toBe(box + gap);
  });

  it('is not indented with the label before the control', () => {
    const rules = [...cssOf(block).matchAll(/([^{}]+)\{[^}]*\}/g)].filter((rule) => rule[1].includes('+ .cck-hint'));
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) expect(rule[1]).toContain(LABEL_BEFORE);
  });

  it('indents with padding and sets no margin on the Hint', () => {
    const rules = [...cssOf(block).matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((rule) => rule[1].includes('+ .cck-hint'));
    for (const rule of rules) expect(rule[2]).not.toMatch(/margin/);
  });

  it('sits in its own file and not in the Hint', () => {
    expect(read('src', 'styles', 'components', `_${block}.scss`)).toContain('+ .cck-hint');
    expect(read('src', 'styles', 'components', '_hint.scss')).not.toContain(`.cck-${block}`);
  });
});
