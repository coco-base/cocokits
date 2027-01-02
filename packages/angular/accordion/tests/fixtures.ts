import { Component, destroyPlatform, provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckAccordionImports } from '../index';

/** The app both the server and the client render: single and multi accordions with open, disabled and templated items. */
@Component({
  selector: 'app-root',
  imports: [CckAccordionImports],
  template: `
    <cck-accordion>
      <cck-accordion-item label="Shipping">Shipping body</cck-accordion-item>
      <cck-accordion-item label="Returns" [expanded]="true">Returns body</cck-accordion-item>
      <cck-accordion-item label="Warranty" [expanded]="true">Warranty body</cck-accordion-item>
    </cck-accordion>
    <cck-accordion multi>
      <cck-accordion-item headingLevel="2" [expanded]="true">
        <ng-template cckAccordionLabel><b>Care</b> guide</ng-template>
        Care body
      </cck-accordion-item>
      <cck-accordion-item label="Locked" disabled>Locked body</cck-accordion-item>
    </cck-accordion>
  `,
})
export class Root {
  protected readonly note = 'Accordion';
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

/**
 * Renders `Root`, or another app, on the server and returns the full HTML. The dev-mode renderer reads `document`, so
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

/** Bootstraps `Root`, or another app, on the client over the current document; `hydrate` reuses server markup. */
export function bootstrapOnClient(
  hydrate: boolean,
  root: Type<unknown> = Root,
): ReturnType<typeof bootstrapApplication> {
  destroyPlatform();
  return bootstrapApplication(root, {
    providers: [provideZonelessChangeDetection(), ...(hydrate ? [provideClientHydration()] : [])],
  });
}
