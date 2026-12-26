import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');

/** Reads a file below the theme package root, for example `read('dist', 'styles.css')`. */
export const read = (...path: string[]): string => readFileSync(join(root, ...path), 'utf8');

/** The declarations of the rule whose selector is exactly `selector`, or undefined. */
export function declarationsOf(css: string, selector: string): string | undefined {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[{}])\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1];
}

/** The trigger classes of the overlays whose open state a Button or an IconButton shows. A Tooltip trigger is not one. */
export const OVERLAY_TRIGGERS =
  '.cck-menu__trigger, .cck-menu__sub-trigger, .cck-popover__trigger, .cck-dialog__trigger';

/** The compiled token stylesheet. */
export const tokensCss: string = read('dist', 'tokens.css');

/** The value of `--cck-<name>` in the declarations `block`, or undefined. */
const valueIn = (block: string | undefined, name: string): string | undefined =>
  block
    ?.split(';')
    .flatMap((line) => (line.trim().startsWith(`--cck-${name}:`) ? [line.slice(line.indexOf(':') + 1).trim()] : []))[0];

/** The selector list and the declarations of every token rule whose list holds `selector` as one of its items. */
const tokenRules = (selector: string): { selectors: string; body: string }[] =>
  [...tokensCss.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{([^}]*)\}/g)]
    .filter((match) => match[1].split(',').some((item) => item.trim() === selector))
    .map((match) => ({ selectors: match[1], body: match[2] }));

/**
 * The value of `--cck-<name>` in the size mode block of `root` (`.cck-button`, mode `md`), or undefined. The block
 * may share its selector list with the default mode (the bare root) or with another root (`alsoFor`).
 */
export const sizeTokenOf = (root: string, mode: string, name: string): string | undefined =>
  valueIn(tokenRules(`${root}[data-size=${mode}]`)[0]?.body, name);

/** The value of `--cck-<name>` in the structure block of `root` (the rule with no size mode), or undefined. */
export const structureTokenOf = (root: string, name: string): string | undefined =>
  tokenRules(root)
    .filter((rule) => !rule.selectors.includes('[data-size='))
    .map((rule) => valueIn(rule.body, name))
    .find((value) => value !== undefined);

/** A token reference as the generated sheet writes an alias: `ref('size-36')` is `var(--cck-size-36)`. */
export const ref = (name: string): string => `var(--cck-${name})`;

/** The selectors of every rule that names a CocoKits class. */
export const selectorsOf = (css: string): string[] =>
  [...css.matchAll(/(?:^|[{}])\s*([^{}@]+?)\s*\{/g)].map((match) => match[1]).filter((s) => s.includes('.cck-'));

/**
 * The declarations of the rule whose selector list holds `selector` as one item, or undefined. The parts that share a
 * look (the four kinds of Menu item, the Menu content and the submenu content) are written as one rule with a list.
 */
export function declarationsInList(css: string, selector: string): string | undefined {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[{}])\\s*(?:[^{}]*,\\s*)?${escaped}\\s*(?:,[^{}]*)?\\{([^}]*)\\}`).exec(css)?.[1];
}

/** The declarations of every rule whose selector list holds `selector` as one item, joined (the rules of one part). */
export function declarationsOfAll(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = `(?:^|[{}])\\s*(?:[^{}]*,\\s*)?${escaped}\\s*(?:,[^{}]*)?\\{([^}]*)\\}`;
  return [...css.matchAll(new RegExp(pattern, 'g'))].map((match) => match[1]).join('\n');
}

/** The value of `--cck-<name>` in the first token rule whose selector list holds `selector` as one item. */
export const tokenOf = (selector: string, name: string): string | undefined =>
  valueIn(tokenRules(selector)[0]?.body, name);

/** The pixels of a `Core / Size` alias: `sizePx('var(--cck-size-24)')` is 24, read from dist/tokens.css. */
export function sizePx(alias: string | undefined): number {
  const step = /^var\(--cck-(size-\d+)\)$/.exec(alias ?? '')?.[1];
  return step ? Number(new RegExp(`--cck-${step}: (\\d+(?:\\.\\d+)?)px;`).exec(tokensCss)?.[1]) : Number.NaN;
}

const REDUCED_MOTION = '@media (prefers-reduced-motion: no-preference)';

/** The start and the end (after its closing brace) of every `@media (prefers-reduced-motion: no-preference)` block. */
function reducedMotionRanges(css: string): [number, number][] {
  const ranges: [number, number][] = [];
  for (let start = css.indexOf(REDUCED_MOTION); start !== -1; start = css.indexOf(REDUCED_MOTION, start + 1)) {
    let depth = 0;
    let end = css.indexOf('{', start);
    for (; end < css.length; end++) {
      if (css[end] === '{') depth++;
      if (css[end] === '}' && --depth === 0) break;
    }
    ranges.push([start, end + 1]);
  }
  return ranges;
}

/**
 * The body of every `@media (prefers-reduced-motion: no-preference)` block of `css`, in order. `state.transition`
 * emits one such block per include, so a sheet has many.
 */
export const reducedMotionBlocks = (css: string): string[] =>
  reducedMotionRanges(css).map(([start, end]) => css.slice(css.indexOf('{', start) + 1, end - 1));

/** `css` without its `@media (prefers-reduced-motion: no-preference)` blocks. */
export const outsideReducedMotion = (css: string): string =>
  reducedMotionRanges(css)
    .reverse()
    .reduce((out, [start, end]) => out.slice(0, start) + out.slice(end), css);

/** The index of the `)` that closes the `(` at `open`. */
function closingParen(text: string, open: number): number {
  let depth = 0;
  let at = open;
  for (; at < text.length; at++) {
    if (text[at] === '(') depth++;
    if (text[at] === ')' && --depth === 0) break;
  }
  return at;
}

/** The items of a selector list: cut at the commas that are outside every parenthesis and bracket. */
export function splitSelectorList(list: string): string[] {
  const items = [''];
  let depth = 0;
  for (const char of list) {
    if (char === '(' || char === '[') depth++;
    if (char === ')' || char === ']') depth--;
    if (char === ',' && depth === 0) items.push('');
    else items[items.length - 1] += char;
  }
  return items.map((item) => item.trim());
}

/**
 * The last compound of one selector: the element the selector styles. The attribute selectors and the arguments of
 * the functions are both left out of the result.
 */
export function subjectOf(selector: string): string {
  let bare = selector.replace(/\[[^\]]*\]/g, '');
  for (let open = bare.indexOf('('); open !== -1; open = bare.indexOf('(')) {
    bare = bare.slice(0, open) + bare.slice(closingParen(bare, open) + 1);
  }
  return bare.split(/[\s>+~]+/).at(-1) ?? '';
}

/**
 * The Selectors 4 specificity of one selector as [ids, classes + attributes + pseudo-classes, elements +
 * pseudo-elements]. `:where()` counts 0; `:not()`, `:is()` and `:has()` count their most specific argument.
 */
export function specificity(selector: string): [number, number, number] {
  const total: [number, number, number] = [0, 0, 0];
  const simple = /\[[^\]]*\]|::?(?:before|after|first-line|first-letter)(?![\w-])|::?[\w-]+|[#.]?[a-zA-Z_-][\w-]*/g;
  for (let match = simple.exec(selector); match; match = simple.exec(selector)) {
    const [token] = match;
    let argument = '';
    if (token.startsWith(':') && selector[simple.lastIndex] === '(') {
      const end = closingParen(selector, simple.lastIndex);
      argument = selector.slice(simple.lastIndex + 1, end);
      simple.lastIndex = end + 1;
    }
    if (token === ':where') continue;
    if (token === ':not' || token === ':is' || token === ':has') {
      const [widest] = splitSelectorList(argument)
        .map(specificity)
        .sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]);
      widest.forEach((count, place) => (total[place] += count));
    } else if (token.startsWith('#')) total[0]++;
    else if (token.startsWith('::') || /^:(before|after|first-line|first-letter)$/.test(token)) total[2]++;
    else if (/^[.[:]/.test(token)) total[1]++;
    else total[2]++;
  }
  return total;
}
