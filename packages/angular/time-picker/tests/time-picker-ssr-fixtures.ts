import { Component, destroyPlatform, provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckTimePickerImports } from '../index';

/** The app both the server and the client render: a closed picker with a name, and one that starts open. */
@Component({
  selector: 'app-root',
  imports: [CckTimePickerImports],
  template: `
    <form>
      <cck-time-picker aria-label="Start" locale="en-US" name="at" [value]="at" />
      <cck-time-picker aria-label="Open" locale="de-DE" [opened]="true" />
    </form>
  `,
})
export class Root {
  protected readonly at = new Date(2026, 11, 5, 14, 35);
}

/** A picker that starts open and has no time to offer. */
@Component({
  selector: 'app-root',
  imports: [CckTimePickerImports],
  template: `<cck-time-picker aria-label="Empty" locale="en-US" [opened]="true" [options]="none" />`,
})
export class EmptyRoot {
  protected readonly none: string[] = [];
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

/** Renders `root` on the server and returns the full HTML; `ngDevMode` is off during the render. */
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

/** Bootstraps `Root` on the client over the current document; `hydrate` reuses server markup. */
export function bootstrapOnClient(hydrate: boolean): ReturnType<typeof bootstrapApplication> {
  destroyPlatform();
  return bootstrapApplication(Root, {
    providers: [provideZonelessChangeDetection(), ...(hydrate ? [provideClientHydration()] : [])],
  });
}
