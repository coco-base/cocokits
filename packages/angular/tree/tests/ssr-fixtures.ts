import { Component, destroyPlatform, provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckTreeImports } from '../index';
import { files, type FileNode } from './fixtures';

/** The app both the server and the client render: an open folder, a selected node and an expandable node. */
@Component({
  selector: 'app-root',
  imports: [CckTreeImports],
  template: `
    <cck-tree
      #tree="cckTree"
      aria-label="Files"
      selectionMode="single"
      [items]="items"
      [getKey]="getKey"
      [getChildren]="getChildren"
      [value]="['docs']"
      [expandedKeys]="['src', 'later']"
    >
      @for (node of tree.nodes(); track node.key) {
        <cck-tree-item [node]="node" [disabled]="node.item.locked || undefined" [expandable]="node.item.expandable">
          <cck-tree-item-indicator />{{ node.item.name }}
        </cck-tree-item>
      }
    </cck-tree>
  `,
})
export class Root {
  protected readonly items = files;
  protected readonly getKey = (file: FileNode): string => file.id;
  protected readonly getChildren = (file: FileNode): readonly FileNode[] | undefined => file.children;
}

/** The same tree in the `multiple` mode with the bubble on: `index` is selected, so its open parent is partly selected. */
@Component({
  selector: 'app-root',
  imports: [CckTreeImports],
  template: `
    <cck-tree
      #tree="cckTree"
      aria-label="Files"
      selectionMode="multiple"
      [bubbleSelect]="true"
      [items]="items"
      [getKey]="getKey"
      [getChildren]="getChildren"
      [value]="['index']"
      [expandedKeys]="['src']"
    >
      @for (node of tree.nodes(); track node.key) {
        <cck-tree-item [node]="node">
          <cck-tree-item-indicator /><cck-tree-item-checkbox />{{ node.item.name }}
        </cck-tree-item>
      }
    </cck-tree>
  `,
})
export class CascadeRoot {
  protected readonly items = files;
  protected readonly getKey = (file: FileNode): string => file.id;
  protected readonly getChildren = (file: FileNode): readonly FileNode[] | undefined => file.children;
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

/** Renders `Root` on the server and returns the full HTML (see the Accordion fixtures for the reasons). */
export async function renderOnServer(root: Type<unknown> = Root): Promise<string> {
  destroyPlatform();
  const flags = globalThis as { ngDevMode?: unknown };
  const devMode = flags.ngDevMode;
  const globalsBefore = Object.getOwnPropertyDescriptors(globalThis);
  flags.ngDevMode = false;
  try {
    return await renderApplication(
      (context) =>
        bootstrapApplication(
          root,
          { providers: [provideZonelessChangeDetection(), provideClientHydration(), provideServerRendering()] },
          context,
        ),
      { document },
    );
  } finally {
    flags.ngDevMode = devMode;
    for (const [name, before] of Object.entries(globalsBefore)) {
      if (Object.getOwnPropertyDescriptor(globalThis, name)?.value !== before.value) {
        Object.defineProperty(globalThis, name, before);
      }
    }
  }
}

/** Bootstraps `Root` on the client over the current document; `hydrate` reuses server markup. */
export function bootstrapOnClient(
  hydrate: boolean,
  root: Type<unknown> = Root,
): ReturnType<typeof bootstrapApplication> {
  destroyPlatform();
  return bootstrapApplication(root, {
    providers: [provideZonelessChangeDetection(), ...(hydrate ? [provideClientHydration()] : [])],
  });
}
