import { Component, destroyPlatform, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckCollapsibleImports } from '../index';

/** The app both the server and the client render: a closed, an open and a disabled collapsible. */
@Component({
  selector: 'app-root',
  imports: [CckCollapsibleImports],
  template: `
    <cck-collapsible>
      <button cckCollapsibleTrigger>Shipping<cck-collapsible-indicator /></button>
      <cck-collapsible-content>Shipping body</cck-collapsible-content>
    </cck-collapsible>
    <cck-collapsible [open]="true">
      <button cckCollapsibleTrigger>Returns</button>
      <cck-collapsible-content>Returns body</cck-collapsible-content>
    </cck-collapsible>
    <cck-collapsible disabled>
      <button cckCollapsibleTrigger>Locked</button>
      <cck-collapsible-content>Locked body</cck-collapsible-content>
    </cck-collapsible>
  `,
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- a template-only test app
export class Root {}

const document = '<html><head></head><body><app-root></app-root></body></html>';

/**
 * Renders `Root` on the server and returns the full HTML. The dev-mode renderer reads `document`, so
 * `ngDevMode` is off during the render, and the DOM globals the server platform overwrites are restored.
 */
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
