import {
  Component,
  destroyPlatform,
  provideZonelessChangeDetection,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckDatePickerImports } from '../index';

/** The app both the server and the client render: a value, an empty range, and a picker that starts open. */
@Component({
  selector: 'app-root',
  imports: [CckDatePickerImports],
  template: `
    <form>
      <cck-date-picker aria-label="Visit" locale="en-US" name="visit" required [value]="day" />
      <cck-date-range-picker aria-label="Trip" locale="en-US" startName="from" endName="to" [value]="trip" />
      <cck-date-picker aria-label="Open" locale="en-US" [opened]="true" [value]="day" />
    </form>
  `,
})
export class Root {
  protected readonly day = new Date(2026, 11, 5, 14, 35);
  protected readonly trip = { start: new Date(2026, 11, 5), end: new Date(2026, 11, 12) };
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

type AnyProvider = Provider | EnvironmentProviders;

const providers = (...extra: AnyProvider[]): AnyProvider[] => [provideZonelessChangeDetection(), ...extra];

/** Renders `Root` on the server and returns the full HTML; `ngDevMode` is off during the render. */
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
          { providers: providers(provideClientHydration(), provideServerRendering()) },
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
  return bootstrapApplication(Root, { providers: providers(...(hydrate ? [provideClientHydration()] : [])) });
}
