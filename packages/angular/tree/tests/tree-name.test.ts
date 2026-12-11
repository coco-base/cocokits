import { render } from '@testing-library/angular';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckTreeImports } from '../index';

const template = (attribute: string): string => `
  <span id="label">Files</span>
  <cck-tree ${attribute} [items]="[1]" [getKey]="key" [getChildren]="none"><cck-tree-item [node]="node" /></cck-tree>`;

const node = {
  key: '1',
  item: 1,
  level: 1,
  parentKey: null,
  posInSet: 1,
  setSize: 1,
  hasChildren: false,
  expanded: false,
  selected: false,
};
const componentProperties = { key: String, none: () => null, node };

describe('Tree name warning', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['', 1],
    ['aria-label="Files"', 0],
    ['aria-labelledby="label"', 0],
  ])('with `%s` warns %i times', async (attribute, count) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { fixture } = await render(template(attribute), { imports: [...CckTreeImports], componentProperties });
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledTimes(count);
  });
});
