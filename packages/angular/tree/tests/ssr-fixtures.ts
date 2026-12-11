import { Component, destroyPlatform, provideZonelessChangeDetection } from '@angular/core';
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
class Root {
  protected readonly items = files;
  protected readonly getKey = (file: FileNode): string => file.id;
  protected readonly getChildren = (file: FileNode): readonly FileNode[] | undefined => file.children;
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

/** Renders `Root` on the server and returns the full HTML (see the Accordion fixtures for the reasons). */
export async function renderOnServer(): Promise<string> {
  destroyPlatform();
  const flags = globalThis as { ngDevMode?: unknown };
  const devMode = flags.ngDevMode;
  const globalsBefore = Object.getOwnPropertyDescriptors(globalThis);
  flags.ngDevMode = false;
  try {
    return await renderApplication(
      (context) =>
        bootstrapApplication(
          Root,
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
export function bootstrapOnClient(hydrate: boolean): ReturnType<typeof bootstrapApplication> {
  destroyPlatform();
  return bootstrapApplication(Root, {
    providers: [provideZonelessChangeDetection(), ...(hydrate ? [provideClientHydration()] : [])],
  });
}
