import { Component, destroyPlatform, provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { CckCheckboxGroupImports } from '../index';

/** A required field with a group and nothing checked. */
@Component({
  selector: 'app-root',
  imports: [CckCheckboxGroupImports, CckCheckboxImports, CckFormFieldImports, CckLabelImports],
  template: `
    <cck-form-field [required]="required">
      <label cckLabel>Toppings</label>
      <cck-checkbox-group>
        <cck-checkbox submitValue="ham">Ham</cck-checkbox>
      </cck-checkbox-group>
    </cck-form-field>
  `,
})
export class Root {
  protected readonly required = true;
}

/** A required field whose group gets `touched` and `submitted` as inputs. */
@Component({
  selector: 'app-root',
  imports: [CckCheckboxGroupImports, CckCheckboxImports, CckFormFieldImports, CckLabelImports],
  template: `
    <cck-form-field required>
      <label cckLabel>Toppings</label>
      <cck-checkbox-group [touched]="on" [submitted]="on">
        <cck-checkbox submitValue="ham">Ham</cck-checkbox>
      </cck-checkbox-group>
    </cck-form-field>
  `,
})
export class FormStateRoot {
  protected readonly on = true;
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

/**
 * Renders `root` on the server and returns the full HTML. The dev-mode renderer reads `document`, so
 * `ngDevMode` is off during the render, and the DOM globals the server platform overwrites are restored.
 */
export async function renderOnServer(root: Type<unknown> = Root): Promise<string> {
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
