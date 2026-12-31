import { describe, expect, it } from 'vitest';
import type { ThemeOption } from '@cocokits/shared';
import { cocokitsThemeConfig } from '../src/index';
import { read, selectorsOf } from './css-test-helpers';

const kebab = (name: string): string => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
const css = read('dist', 'styles.css');
const lists = selectorsOf(css).map((list) => list.split(',').map((item) => item.trim()));

/** Every component with a default size: the classes of the parts that carry it, and the default. */
const sized = Object.entries(cocokitsThemeConfig.components).flatMap(([component, options]) => {
  const size = (options as Record<string, ThemeOption | undefined>).size;
  if (size === undefined || size.default === null) return [];
  const classes = (size.partNames ?? ['root']).map(
    (part) => `.cck-${component}${part === 'root' ? '' : `__${kebab(part)}`}`,
  );
  return [{ component, classes, mode: String(size.default) }];
});

/** The docs say of `size` set to `null`: "It looks like the default". The part then has its class only. */
describe('a part with no size looks like the default size', () => {
  it('finds the components', () => {
    expect(sized.length).toBeGreaterThan(20);
  });

  it.each(sized)('$component: each rule of $mode also lists the bare class', ({ classes, mode }) => {
    const withRule = classes.flatMap((name) =>
      lists.filter((list) => list.includes(`${name}[data-size=${mode}]`)).map((list) => ({ name, list })),
    );
    // One part is enough: the others can take the tokens from it.
    expect(withRule).not.toEqual([]);
    for (const { name, list } of withRule) expect(list).toContain(name);
  });
});
