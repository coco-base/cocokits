import { Component, signal } from '@angular/core';
import type { TreeNodeConfig, TreeNode, TreeSelectionMode } from '../index';
import { CckTreeImports } from '../index';

/** One item of the test data. */
export interface FileNode {
  readonly id: string;
  readonly name: string;
  readonly locked?: boolean;
  readonly expandable?: boolean;
  readonly children?: readonly FileNode[];
}

/** Three levels: src > app > main, util; docs > guide; a locked file; a folder that loads later. */
export const files: readonly FileNode[] = [
  {
    id: 'src',
    name: 'src',
    children: [
      {
        id: 'app',
        name: 'app',
        children: [
          { id: 'main', name: 'main.ts' },
          { id: 'util', name: 'util.ts' },
        ],
      },
      { id: 'index', name: 'index.ts' },
    ],
  },
  { id: 'docs', name: 'docs', children: [{ id: 'guide', name: 'guide.md' }] },
  { id: 'lock', name: 'lock.json', locked: true },
  { id: 'later', name: 'later', expandable: true },
];

/** A tree the tests drive through its signals. */
@Component({
  selector: 'app-host',
  imports: [CckTreeImports],
  template: `
    <cck-tree
      #tree="cckTree"
      aria-label="Files"
      [items]="items()"
      [getKey]="getKey"
      [getChildren]="getChildren"
      [selectionMode]="mode()"
      [propagateSelect]="propagate()"
      [bubbleSelect]="bubble()"
      [nodeConfig]="nodeConfig()"
      [(value)]="value"
      [(expandedKeys)]="expanded"
      (valueChange)="log.push('value ' + $event.join())"
      (expandedKeysChange)="log.push('expanded ' + $event.join())"
    >
      @for (node of tree.nodes(); track node.key) {
        <cck-tree-item [node]="node" [disabled]="node.item.locked || undefined" [expandable]="node.item.expandable">
          <cck-tree-item-indicator /><cck-tree-item-checkbox />{{ node.item.name }}
        </cck-tree-item>
      }
    </cck-tree>
    <button type="button">outside</button>
  `,
})
export class Host {
  readonly items = signal<readonly FileNode[]>(files);
  readonly mode = signal<TreeSelectionMode>('none');
  readonly propagate = signal(false);
  readonly bubble = signal(false);
  readonly value = signal<readonly string[]>([]);
  readonly expanded = signal<readonly string[]>([]);
  readonly nodeConfig = signal<((node: TreeNode<FileNode>) => TreeNodeConfig) | undefined>(undefined);
  readonly log: string[] = [];
  readonly getKey = (file: FileNode): string => file.id;
  readonly getChildren = (file: FileNode): readonly FileNode[] | undefined => file.children;
}
