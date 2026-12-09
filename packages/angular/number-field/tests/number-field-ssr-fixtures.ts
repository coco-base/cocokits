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
import { CckHintImports } from '@cocokits/angular/hint';
import { CckLabelImports } from '@cocokits/angular/label';
import { CckNumberFieldImports } from '../index';

/** The app both the server and the client render: null, a plain number, a EUR price and a `fa-IR` number. */
@Component({
  selector: 'app-root',
  imports: [CckNumberFieldImports, CckFormFieldImports, CckLabelImports, CckHintImports],
  template: `
    <form>
      <cck-form-field id="qty-field">
        <label cckLabel>Quantity</label>
        <cck-number-field name="qty" required [min]="0">
          <button cckNumberFieldDecrement></button>
          <input cckNumberFieldInput placeholder="0" />
          <button cckNumberFieldIncrement></button>
        </cck-number-field>
        <cck-hint>Pick a number.</cck-hint>
      </cck-form-field>
      <cck-number-field [value]="price" locale="en-US">
        <input cckNumberFieldInput aria-label="Plain" />
      </cck-number-field>
      <cck-number-field [value]="price" locale="en-US" [formatOptions]="{ style: 'currency', currency: 'EUR' }">
        <input cckNumberFieldInput aria-label="Price" />
      </cck-number-field>
      <cck-number-field [value]="12" locale="fa-IR" disabled>
        <input cckNumberFieldInput aria-label="Persian" />
      </cck-number-field>
    </form>
  `,
})
export class Root {
  protected readonly price = 1234.5;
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
