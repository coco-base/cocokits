import { describe, expect, it } from 'vitest';
import { read } from './css-test-helpers';

const listCss = read('dist', 'components', 'chip-list.css');
const autocompleteCss = read('dist', 'components', 'autocomplete.css');
const FORCED = '@media (forced-colors: active)';
const HOSTED = '.cck-chip-list > .cck-autocomplete__input';
const INPUT = '.cck-autocomplete__input';

/** A rule as the compiled sheets print it: its selector and its declarations by property. */
interface Rule {
  selector: string;
  props: Map<string, string>;
}

const rulesIn = (css: string): Rule[] =>
  [...css.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{([^{}]*)\}/g)].map((match) => ({
    selector: match[1],
    props: new Map(
      match[2]
        .split(';')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => [line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim()]),
    ),
  }));

/** The part of `css` from the forced-colors media block to its closing brace. */
function forcedBlock(css: string): string {
  const start = css.indexOf(FORCED);
  let depth = 0;
  for (let end = css.indexOf('{', start); end < css.length; end++) {
    if (css[end] === '{') depth++;
    if (css[end] === '}' && --depth === 0) return css.slice(start, end + 1);
  }
  return '';
}

/** The compiled sheets repeat the media block per mixin: every block, in order. */
function forcedBlocks(css: string): string[] {
  const blocks: string[] = [];
  for (let from = css.indexOf(FORCED); from !== -1; from = css.indexOf(FORCED, from + 1)) {
    blocks.push(forcedBlock(css.slice(from)));
  }
  return blocks;
}

/** `css` without its forced-colors media blocks. */
const withoutForced = (css: string): string => forcedBlocks(css).reduce((out, block) => out.replace(block, ''), css);

/** Specificity of a selector as [ids, classes + attributes + pseudo-classes, pseudo-elements]; `:where()` counts 0. */
function specificity(selector: string): [number, number, number] {
  const flat = selector.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '');
  const pseudoElements = (flat.match(/::[\w-]+/g) ?? []).length;
  const classes = (flat.match(/\.[\w-]+|\[[^\]]*\]|(?<!:):[\w-]+/g) ?? []).length;
  return [0, classes, pseudoElements];
}

const higher = (a: string, b: string): boolean => {
  const [, ac, ae] = specificity(a);
  const [, bc, be] = specificity(b);
  return ac > bc || (ac === bc && ae > be);
};

const autocompleteRest = rulesIn(withoutForced(autocompleteCss));
const autocompleteForced = rulesIn(forcedBlocks(autocompleteCss).join('\n'));
const hostedRest = rulesIn(withoutForced(listCss)).filter((rule) => rule.selector.includes(HOSTED));
const hostedForced = rulesIn(forcedBlocks(listCss).join('\n')).filter((rule) => rule.selector.includes(HOSTED));

/** The longhands a shorthand of the reset sets. */
const COVERS: Record<string, string[]> = {
  border: ['border-color', 'border-style', 'border-width'],
  padding: ['padding-block', 'padding-inline'],
  font: ['font-family', 'font-size', 'line-height'],
  transition: ['transition-property', 'transition-duration', 'transition-timing-function'],
};
const declared = (rules: Rule[], selector: string): Set<string> => {
  const names = new Set<string>();
  for (const rule of rules.filter((item) => item.selector === selector)) {
    for (const name of rule.props.keys()) {
      names.add(name);
      (COVERS[name] ?? []).forEach((longhand) => names.add(longhand));
    }
  }
  return names;
};
/** What the plain text box sets itself, by property: a value the Autocomplete input sets alike needs no reset. */
const plain = new Map<string, Set<string>>();
for (const rule of rulesIn(withoutForced(listCss)).filter((item) =>
  item.selector.startsWith('.cck-chip-list__input'),
)) {
  for (const [name, value] of rule.props) plain.set(name, (plain.get(name) ?? new Set<string>()).add(value));
}
/** The properties a rule of the Autocomplete input sets to a value other than the plain text box's, without its private custom properties. */
const setBy = (rules: Rule[], selector: string): string[] =>
  rules
    .filter((rule) => rule.selector === selector)
    .flatMap((rule) =>
      [...rule.props].filter(([name, value]) => !name.startsWith('--') && !plain.get(name)?.has(value)),
    )
    .map(([name]) => name);

/** One case per state rule of `.cck-autocomplete__input` (the specificity of the hosted rule comes with it). */
const STATES: { name: string; from: string; to: string; scope: 'rest' | 'forced' }[] = [
  { name: 'rest', from: INPUT, to: HOSTED, scope: 'rest' },
  { name: '::placeholder', from: `${INPUT}::placeholder`, to: `${HOSTED}::placeholder`, scope: 'rest' },
  { name: ':hover', from: `${INPUT}:where(:hover)`, to: HOSTED, scope: 'rest' },
  {
    name: 'invalid',
    from: `${INPUT}:where([data-invalid]):where([aria-invalid=true])`,
    to: HOSTED,
    scope: 'rest',
  },
  { name: 'read-only', from: `${INPUT}:where([data-readonly])`, to: HOSTED, scope: 'rest' },
  {
    name: 'read-only ::placeholder',
    from: `${INPUT}:where([data-readonly])::placeholder`,
    to: `${HOSTED}::placeholder`,
    scope: 'rest',
  },
  { name: 'disabled', from: `${INPUT}:where([data-disabled], :disabled)`, to: HOSTED, scope: 'rest' },
  { name: ':focus-visible', from: `${INPUT}:focus-visible`, to: `${HOSTED}:focus-visible`, scope: 'rest' },
  { name: 'forced rest', from: INPUT, to: HOSTED, scope: 'forced' },
  { name: 'forced read-only', from: `${INPUT}:where([data-readonly])`, to: HOSTED, scope: 'forced' },
  { name: 'forced disabled', from: `${INPUT}:where([data-disabled], :disabled)`, to: HOSTED, scope: 'forced' },
  {
    name: 'forced disabled ::placeholder',
    from: `${INPUT}:where([data-disabled], :disabled)::placeholder`,
    to: `${HOSTED}:where([data-disabled], :disabled)::placeholder`,
    scope: 'forced',
  },
  { name: 'forced :focus-visible', from: `${INPUT}:focus-visible`, to: `${HOSTED}:focus-visible`, scope: 'forced' },
];

describe('hosted Chip list text box output', () => {
  it('keeps the Autocomplete input rules in the sheet this reset answers', () => {
    expect(setBy(autocompleteRest, INPUT).length).toBeGreaterThan(8);
    expect(setBy(autocompleteRest, `${INPUT}::placeholder`)).toEqual(['color']);
    expect(setBy(autocompleteForced, `${INPUT}:where([data-disabled], :disabled)::placeholder`)).toEqual(['color']);
  });

  it.each(STATES)('resets every property of the $name rule under a more specific selector', (state) => {
    const source = state.scope === 'rest' ? autocompleteRest : autocompleteForced;
    const hosted = state.scope === 'rest' ? hostedRest : hostedForced;
    const properties = setBy(source, state.from);
    expect(properties.length).toBeGreaterThan(0);
    expect(hosted.some((rule) => rule.selector === state.to)).toBe(true);
    // The bare rest rule and `:focus-visible` need more than the rule they answer.
    expect(higher(state.to, state.from)).toBe(true);
    const names = declared(hosted, state.to);
    // A `:where()` state is covered by the rest rule of the reset, which is more specific than every state.
    const covered = state.to === HOSTED ? declared(hostedRest, HOSTED) : names;
    expect(properties.filter((name) => !covered.has(name) && !names.has(name))).toEqual([]);
  });

  it('beats the specificity of each rule of the input with its own selector', () => {
    expect(specificity(HOSTED)).toEqual([0, 2, 0]);
    expect(specificity(`${HOSTED}:focus-visible`)).toEqual([0, 3, 0]);
    expect(specificity(`${HOSTED}::placeholder`)).toEqual([0, 2, 1]);
    expect(specificity(`${HOSTED}:where([data-disabled], :disabled)::placeholder`)).toEqual([0, 2, 1]);
  });

  it.each([
    [HOSTED, 'padding', '0'],
    [HOSTED, 'border', '0'],
    [HOSTED, 'border-radius', '0'],
    [HOSTED, 'background-color', 'transparent'],
    [HOSTED, 'box-shadow', 'none'],
    [HOSTED, 'min-block-size', 'auto'],
    [HOSTED, 'opacity', '1'],
    [HOSTED, 'color', 'inherit'],
    [HOSTED, 'font-family', 'inherit'],
    [HOSTED, 'font-size', 'inherit'],
    [HOSTED, 'line-height', 'inherit'],
    [HOSTED, 'letter-spacing', 'inherit'],
    [`${HOSTED}::placeholder`, 'color', 'var(--cck-chip-list-placeholder-color)'],
    [`${HOSTED}::placeholder`, 'opacity', '1'],
    [`${HOSTED}:focus-visible`, 'outline', 'none'],
    [`${HOSTED}:focus-visible`, 'box-shadow', 'none'],
  ])('sets the value of the plain text box: %s %s %s', (selector, property, value) => {
    expect(hostedRest.find((rule) => rule.selector === selector)?.props.get(property)).toBe(value);
  });

  it('reads only tokens of the Chip list', () => {
    const own = [...listCss.matchAll(/\.cck-chip-list > \.cck-autocomplete__input[^{]*\{([^}]*)\}/g)].flatMap((match) =>
      [...match[1].matchAll(/var\((--[\w-]+)/g)].map((token) => token[1]),
    );
    expect(own.every((name) => name.startsWith('--cck-chip-list-'))).toBe(true);
  });
});
