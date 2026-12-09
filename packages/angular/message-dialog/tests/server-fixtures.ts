import { destroyPlatform, provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';

const document = '<html><head></head><body><app-root></app-root></body></html>';

/**
 * Renders `app` on the server and returns the full HTML. The dev-mode renderer reads `document`, so `ngDevMode` is
 * off during the render, and the DOM globals the server platform overwrites are restored.
 */
export async function renderOnServer(app: Type<unknown>): Promise<string> {
  destroyPlatform();
  const flags = globalThis as { ngDevMode?: unknown };
  const devMode = flags.ngDevMode;
  const globalsBefore = Object.getOwnPropertyDescriptors(globalThis);
  flags.ngDevMode = false;
  try {
    return await renderApplication(
      (context) =>
        bootstrapApplication(
          app,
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

/** Bootstraps `app` on the client over the current document; `hydrate` reuses server markup. */
export function bootstrapOnClient(hydrate: boolean, app: Type<unknown>): ReturnType<typeof bootstrapApplication> {
  destroyPlatform();
  return bootstrapApplication(app, {
    providers: [provideZonelessChangeDetection(), ...(hydrate ? [provideClientHydration()] : [])],
  });
}
