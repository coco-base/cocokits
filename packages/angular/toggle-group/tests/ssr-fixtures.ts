import { Component, destroyPlatform, provideZonelessChangeDetection, type Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckToggleImports } from '@cocokits/angular/toggle';
import { CckToggleGroupImports } from '../index';

/** The app both the server and the client render: a form with a single group and a multiple group. */
@Component({
  selector: 'app-root',
  imports: [CckToggleGroupImports, CckToggleImports],
  template: `
    <form aria-label="Styles">
      <cck-toggle-group aria-label="Align" name="align" [value]="align" orientation="vertical" required>
        <button cckToggle value="left">Left</button>
        <button cckToggle value="center">Center</button>
        <button cckToggle value="right" disabled>Right</button>
      </cck-toggle-group>
      <cck-toggle-group aria-label="Style" name="style" multiple [value]="styles">
        <button cckToggle value="bold">Bold</button>
        <button cckToggle value="italic">Italic</button>
      </cck-toggle-group>
      <button cckToggle aria-label="Mute" [pressed]="true">M</button>
    </form>
  `,
})
export class Root {
  protected readonly align = 'center';
  protected readonly styles = ['italic', 'bold'];
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

/**
 * Renders `Root` on the server and returns the full HTML. The dev-mode renderer reads `document`, so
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
      (context) => {
        return bootstrapApplication(
          root,
          {
            providers: [provideZonelessChangeDetection(), provideClientHydration(), provideServerRendering()],
          },
          context,
        );
      },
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
