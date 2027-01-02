import { describe, expect, it } from 'vitest';
import { read } from './css-test-helpers';

/** The text in the parentheses that open just before `start`. */
function argument(css: string, start: number): string {
  let depth = 1;
  let end = start;
  while (depth > 0 && end < css.length) {
    if (css[end] === '(') depth += 1;
    if (css[end] === ')') depth -= 1;
    end += 1;
  }
  return css.slice(start, end - 1);
}

/** The `:has()` arguments that hold another `:has()`: a browser drops the whole rule of such a selector. */
function nestedHas(css: string): string[] {
  return [...css.matchAll(/:has\(/g)]
    .map((match) => argument(css, match.index + match[0].length))
    .filter((text) => text.includes(':has('));
}

describe('selectors a browser accepts', () => {
  it('finds a :has() inside another one', () => {
    expect(nestedHas('.a:has(+ .b:has(> .c)) {} .d:has(> :not(.e)) {}')).toEqual(['+ .b:has(> .c)']);
  });

  it('puts no :has() inside another one', () => {
    expect(nestedHas(read('dist', 'styles.css'))).toEqual([]);
  });
});
