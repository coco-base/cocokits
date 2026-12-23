import {
  Component,
  destroyPlatform,
  provideZonelessChangeDetection,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { provideCckTheme } from '@cocokits/angular-core';
import { defineThemeConfig } from '@cocokits/shared';
import { CckSkeletonImports } from '../index';

/** The app both the server and the client render. */
@Component({
  selector: 'app-root',
  imports: [CckSkeletonImports],
  template: `
    <cck-skeleton />
    <cck-skeleton class="mine" aria-hidden="false" [id]="id" />
  `,
})
export class Root {
  protected readonly id = 'line';
}

const document = '<html><head></head><body><app-root></app-root></body></html>';

type AnyProvider = Provider | EnvironmentProviders;

/** A small theme config with the two Skeleton options of the cocokits theme. */
const testThemeConfig = defineThemeConfig({
  name: 'test',
  components: {
    skeleton: {
      shape: { attrName: 'shape', values: ['text', 'rectangle', 'circle'], default: 'text' },
      animation: { attrName: 'animation', values: ['pulse', 'wave', 'none'], default: 'pulse' },
    },
  },
});

const providers = (...extra: AnyProvider[]): AnyProvider[] => [
  provideZonelessChangeDetection(),
  provideCckTheme(testThemeConfig),
  ...extra,
];

/**
 * Renders `Root` on the server and returns the full HTML. The dev-mode renderer reads `document`,
 * so `ngDevMode` is off during the render, and the DOM globals the server platform overwrites are
 * restored afterwards.
 */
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
  return bootstrapApplication(Root, {
    providers: providers(...(hydrate ? [provideClientHydration()] : [])),
  });
}
