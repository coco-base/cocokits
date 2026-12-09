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
import { CckFileUploadImports } from '../index';

/** The app both the server and the client render: a field, a dropzone with a trigger, the facts. */
@Component({
  selector: 'app-root',
  imports: [CckFileUploadImports, CckFormFieldImports, CckLabelImports],
  template: `
    <form>
      <cck-form-field id="docs-field">
        <label cckLabel>Documents</label>
        <cck-file-upload name="docs" required multiple [accept]="accept">
          <cck-file-upload-dropzone>
            Drop files here
            <button type="button" cckFileUploadTrigger>Browse</button>
          </cck-file-upload-dropzone>
        </cck-file-upload>
      </cck-form-field>
      <cck-file-upload id="mine" aria-label="Photos" disabled>
        <button type="button" cckFileUploadTrigger>Off</button>
      </cck-file-upload>
    </form>
  `,
})
export class Root {
  protected readonly accept = 'image/*,.pdf';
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
