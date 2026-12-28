import { Component, destroyPlatform, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckCalendarImports } from '../index';

/** The app both the server and the client render: both roots, one with a value and `autoFocus`, one with a range, two months. */
@Component({
  selector: 'app-root',
  imports: [CckCalendarImports],
  template: `
    <cck-calendar aria-label="Date" defaultFocusedValue="2026-12-05" [value]="date" autoFocus />
    <cck-range-calendar aria-label="Trip" defaultFocusedValue="2026-12-05" [numberOfMonths]="2" [value]="trip" />
  `,
})
export class Root {
  protected readonly date = new Date(2026, 11, 10);
  protected readonly trip = { start: new Date(2026, 11, 8), end: new Date(2026, 11, 12) };
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

/** Renders `Root` on the server and returns the full HTML. The DOM globals the server platform overwrites are restored. */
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
