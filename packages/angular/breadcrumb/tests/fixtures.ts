import { Component, destroyPlatform, provideZonelessChangeDetection, type ApplicationRef } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckBreadcrumbImports } from '../index';

/** A trail of three items with two separators and an ellipsis in a button, as the server and the client render it. */
export const TRAIL = `
  <nav cckBreadcrumb>
    <ol cckBreadcrumbList>
      <li cckBreadcrumbItem><a cckBreadcrumbLink href="/">Home</a></li>
      <li cckBreadcrumbSeparator></li>
      <li cckBreadcrumbItem><button type="button" aria-label="Show 2 hidden pages"><cck-breadcrumb-ellipsis /></button></li>
      <li cckBreadcrumbSeparator></li>
      <li cckBreadcrumbItem><cck-breadcrumb-page>Order</cck-breadcrumb-page></li>
    </ol>
  </nav>`;

@Component({ selector: 'app-root', imports: [CckBreadcrumbImports], template: TRAIL })
export class Root {
  readonly ready = true;
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

/** Renders `Root` on the server and returns the HTML (`ngDevMode` off during the render, globals restored). */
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
export async function bootstrapOnClient(hydrate: boolean): Promise<ApplicationRef> {
  destroyPlatform();
  return bootstrapApplication(Root, {
    providers: [provideZonelessChangeDetection(), ...(hydrate ? [provideClientHydration()] : [])],
  });
}
