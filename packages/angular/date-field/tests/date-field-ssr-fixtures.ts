import {
  Component,
  destroyPlatform,
  provideZonelessChangeDetection,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { CckTimeFieldImports } from '@cocokits/angular/time-field';
import { CckDateFieldImports } from '../index';

/** The app both the server and the client render: a value, an empty field, a 12-hour time and a Persian field. */
@Component({
  selector: 'app-root',
  imports: [CckDateFieldImports, CckTimeFieldImports, CckFormFieldImports, CckLabelImports],
  template: `
    <form>
      <cck-form-field id="birthday">
        <label cckLabel>Birthday</label>
        <cck-date-field locale="en-US" name="day" required [value]="day" />
      </cck-form-field>
      <cck-date-field aria-label="Empty" locale="en-US" />
      <cck-time-field aria-label="Start" locale="en-US" [value]="day" name="at" />
      <cck-date-field aria-label="Persian" locale="fa-IR" [value]="day" />
    </form>
  `,
})
export class Root {
  protected readonly day = new Date(2026, 11, 5, 14, 35);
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
