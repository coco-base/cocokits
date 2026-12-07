import { Component, signal } from '@angular/core';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckTreeImports, type TreeNode, type TreeNodeConfig } from '@cocokits/angular/tree';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { render } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import { CckTreeItemTheme, CckTreeTheme, type CckTreeItemColor, type CckTreeSize } from '../src/index';
import { providers } from './helpers';

interface Entry {
  readonly id: string;
  readonly children?: readonly Entry[];
}

const entries: readonly Entry[] = [{ id: 'src', children: [{ id: 'app' }] }, { id: 'lock' }];

@Component({
  imports: [CckTreeImports, CckTreeTheme, CckTreeItemTheme],
  template: `
    <cck-tree
      #tree="cckTree"
      aria-label="Files"
      [size]="size()"
      [items]="items"
      [getKey]="getKey"
      [getChildren]="getChildren"
      [nodeConfig]="nodeConfig()"
      [expandedKeys]="['src']"
    >
      @for (node of tree.nodes(); track node.key) {
        <cck-tree-item [node]="node" [color]="color()">{{ node.item.id }}</cck-tree-item>
      }
    </cck-tree>
  `,
})
class Host {
  readonly items = entries;
  readonly size = signal<CckTreeSize | null | undefined>(undefined);
  readonly color = signal<CckTreeItemColor | null | undefined>(undefined);
  readonly nodeConfig = signal<((node: TreeNode<Entry>) => TreeNodeConfig) | undefined>(undefined);
  readonly getKey = (entry: Entry): string => entry.id;
  readonly getChildren = (entry: Entry): readonly Entry[] | undefined => entry.children;
}

@Component({
  imports: [CckTreeImports, CckTreeTheme, CckTreeItemTheme],
  template: `
    <cck-tree
      #tree="cckTree"
      aria-label="Files"
      size="sm"
      [items]="items"
      [getKey]="getKey"
      [getChildren]="getChildren"
    >
      @for (node of tree.nodes(); track node.key) {
        <cck-tree-item [node]="node" color="danger">{{ node.item.id }}</cck-tree-item>
      }
    </cck-tree>
  `,
})
class Fixed {
  readonly items = entries;
  readonly getKey = (entry: Entry): string => entry.id;
  readonly getChildren = (entry: Entry): readonly Entry[] | undefined => entry.children;
}

const options = cocokitsThemeConfig.components.tree;
const root = (container: Element): Element => {
  const element = container.querySelector('.cck-tree');
  if (!element) throw new Error('no .cck-tree');
  return element;
};
const item = (container: Element, text: string): Element => {
  const found = [...container.querySelectorAll('.cck-tree__item')].find((el) => el.textContent.includes(text));
  if (!found) throw new Error(`no item ${text}`);
  return found;
};

describe('theme directives on the tree', () => {
  it('renders the config defaults', async () => {
    const { container } = await render(Host, { providers });
    expect(root(container).getAttribute('data-size')).toBe(options.size.default);
    expect(item(container, 'src').getAttribute('data-color')).toBe(options.color.default);
  });

  it('keeps no option as an attribute on the host', async () => {
    const { container } = await render(Fixed, { providers });
    expect(root(container).getAttribute('data-size')).toBe('sm');
    expect(item(container, 'src').getAttribute('data-color')).toBe('danger');
    expect(root(container).hasAttribute('size')).toBe(false);
    expect(item(container, 'src').hasAttribute('color')).toBe(false);
  });

  it.each(options.size.values)('the size input renders data-size %s', async (value) => {
    const { container, fixture } = await render(Host, { providers });
    fixture.componentInstance.size.set(value);
    await fixture.whenStable();
    expect(root(container).getAttribute('data-size')).toBe(value);
  });

  it.each(options.color.values)('the color input renders data-color %s', async (value) => {
    const { container, fixture } = await render(Host, { providers });
    fixture.componentInstance.color.set(value);
    await fixture.whenStable();
    expect(item(container, 'src').getAttribute('data-color')).toBe(value);
  });

  it('null removes the attribute', async () => {
    const { container, fixture } = await render(Host, { providers });
    fixture.componentInstance.size.set(null);
    fixture.componentInstance.color.set(null);
    await fixture.whenStable();
    expect(root(container).hasAttribute('data-size')).toBe(false);
    expect(item(container, 'src').hasAttribute('data-color')).toBe(false);
  });

  it('the provider override wins over the default', async () => {
    const overridden = [
      provideCckTheme(cocokitsThemeConfig, { tree: { size: 'lg', color: 'danger' } }),
      ...providers.slice(1),
    ];
    const { container } = await render(Host, { providers: overridden });
    expect(root(container).getAttribute('data-size')).toBe('lg');
    expect(item(container, 'lock').getAttribute('data-color')).toBe('danger');
  });

  it('the tone of nodeConfig renders data-color and wins over the input', async () => {
    const { container, fixture } = await render(Host, { providers });
    fixture.componentInstance.color.set('default');
    fixture.componentInstance.nodeConfig.set((node) => (node.key === 'lock' ? { tone: 'danger' } : {}));
    await fixture.whenStable();
    expect(item(container, 'lock').getAttribute('data-color')).toBe('danger');
    expect(item(container, 'src').getAttribute('data-color')).toBe('default');
  });

  it('an undeclared tone renders nothing and logs once', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { container, fixture } = await render(Host, { providers });
    fixture.componentInstance.color.set(null);
    fixture.componentInstance.nodeConfig.set((node) => (node.key === 'lock' ? { tone: 'nope' } : {}));
    await fixture.whenStable();
    fixture.componentInstance.size.set('lg');
    await fixture.whenStable();
    expect(item(container, 'lock').hasAttribute('data-color')).toBe(false);
    expect(error).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });

  it('renders no theme attribute without the theme provider', async () => {
    const { container } = await render(Host);
    expect(root(container).hasAttribute('data-size')).toBe(false);
    expect(item(container, 'src').hasAttribute('data-color')).toBe(false);
  });
});
