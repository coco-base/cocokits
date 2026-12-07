import { Component } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { render } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import { CckTreeImports, provideCckTreeConfig, type TreeNode, type TreeNodeConfig } from '../index';
import { files, type FileNode } from './fixtures';
import { item } from './queries';

const mark = (key: string): ((node: TreeNode) => TreeNodeConfig) => {
  return (node) => (node.key === key ? { disabled: true, description: `marked ${key}` } : {});
};

@Component({
  imports: [CckTreeImports],
  template: `
    <cck-tree
      #tree="cckTree"
      aria-label="Files"
      [items]="items"
      [getKey]="getKey"
      [getChildren]="getChildren"
      [nodeConfig]="own"
    >
      @for (node of tree.nodes(); track node.key) {
        <cck-tree-item [node]="node">{{ node.item.name }}</cck-tree-item>
      }
    </cck-tree>
  `,
})
class Configured {
  readonly items = files;
  readonly own: ((node: TreeNode<FileNode>) => TreeNodeConfig) | undefined = (node) =>
    node.key === 'src' ? { disabled: true, description: 'instance' } : {};
  readonly getKey = (file: FileNode): string => file.id;
  readonly getChildren = (file: FileNode): readonly FileNode[] | undefined => file.children;
}

@Component({
  imports: [CckTreeImports],
  template: `
    <cck-tree #tree="cckTree" aria-label="Files" [items]="items" [getKey]="getKey" [getChildren]="getChildren">
      @for (node of tree.nodes(); track node.key) {
        <cck-tree-item [node]="node" [disabled]="false">{{ node.item.name }}</cck-tree-item>
      }
    </cck-tree>
  `,
})
class OwnDisabled {
  readonly items = files;
  readonly getKey = (file: FileNode): string => file.id;
  readonly getChildren = (file: FileNode): readonly FileNode[] | undefined => file.children;
}

describe('Tree config', () => {
  it('uses the instance function first', async () => {
    await render(Configured, { providers: [provideCckTreeConfig({ nodeConfig: mark('docs') })] });
    expect(item('src').hasAttribute('data-disabled')).toBe(true);
    expect(item('src').getAttribute('aria-description')).toBe('instance');
    expect(item('docs').hasAttribute('data-disabled')).toBe(false);
  });

  it.each([
    ['the nearest provider', [provideCckTreeConfig({ nodeConfig: mark('docs') })]],
    [
      'the provider over the app-wide key',
      [provideCckConfig({ tree: { nodeConfig: mark('lock') } }), provideCckTreeConfig({ nodeConfig: mark('docs') })],
    ],
  ])('uses %s', async (_name, providers) => {
    await render(Configured, { providers, componentProperties: { own: undefined } });
    expect(item('docs').getAttribute('aria-description')).toBe('marked docs');
    expect(item('docs').getAttribute('data-disabled')).toBe('');
    expect(item('lock').hasAttribute('aria-description')).toBe(false);
  });

  it('uses the app-wide key and none', async () => {
    await render(Configured, {
      providers: [provideCckConfig({ tree: { nodeConfig: mark('later') } })],
      componentProperties: { own: undefined },
    });
    expect(item('later').getAttribute('aria-description')).toBe('marked later');
    expect(item('docs').hasAttribute('aria-description')).toBe(false);
  });

  it('lets the own disabled input win over the config, and logs nothing for an unthemed tone', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await render(OwnDisabled, {
      providers: [provideCckTreeConfig({ nodeConfig: () => ({ disabled: true, tone: 'danger' }) })],
    });
    expect(item('src').hasAttribute('data-disabled')).toBe(false);
    expect(item('src').hasAttribute('data-color')).toBe(false);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
