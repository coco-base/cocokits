import { Component, destroyPlatform, provideZonelessChangeDetection, type Provider, type Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckTableImports } from '../index';

/** The app both the server and the client render: a start sort and one open row. */
@Component({
  selector: 'app-root',
  imports: [CckTableImports],
  template: `
    <table cckTable aria-label="Orders" [sort]="{ column: 'total', direction: 'descending' }" [expandedKeys]="['a']">
      <thead cckTableHeader>
        <tr cckTableHeaderRow>
          <th cckTableHeaderCell column="name"><button cckTableSortTrigger>Name</button></th>
          <th cckTableHeaderCell column="total"><button cckTableSortTrigger>Total</button></th>
        </tr>
      </thead>
      <tbody cckTableBody>
        <tr cckTableRow value="a" [selected]="true">
          <th cckTableRowHeaderCell>A</th>
          <td cckTableCell><button cckTableExpandTrigger></button></td>
        </tr>
        <tr cckTableDetailRow value="a">
          <td cckTableDetailCell colspan="2">Detail A</td>
        </tr>
        <tr cckTableRow value="b">
          <th cckTableRowHeaderCell>B</th>
          <td cckTableCell><button cckTableExpandTrigger></button></td>
        </tr>
        <tr cckTableDetailRow value="b">
          <td cckTableDetailCell colspan="2">Detail B</td>
        </tr>
      </tbody>
    </table>
  `,
})
export class Root {
  protected readonly note = 'Table';
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

/** Renders `root` (default `Root`) on the server and returns the full HTML; the DOM globals the server platform overwrites are restored. */
export async function renderOnServer(root: Type<unknown> = Root, providers: Provider[] = []): Promise<string> {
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
          {
            providers: [
              provideZonelessChangeDetection(),
              provideClientHydration(),
              provideServerRendering(),
              ...providers,
            ],
          },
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

/** Bootstraps `root` (default `Root`) on the client over the current document; `hydrate` reuses server markup. */
export function bootstrapOnClient(
  hydrate: boolean,
  root: Type<unknown> = Root,
  providers: Provider[] = [],
): ReturnType<typeof bootstrapApplication> {
  destroyPlatform();
  return bootstrapApplication(root, {
    providers: [provideZonelessChangeDetection(), ...(hydrate ? [provideClientHydration()] : []), ...providers],
  });
}
